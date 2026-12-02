import { BadRequestException, Controller, Delete, Get, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown, Post, Body, Query, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { Env } from '../../config/env.js';
import { AdminGuard } from '../auth/admin.guard.js';

const CHANNEL = 'UCKQV-Y0KekWMjfVbgWLasvA';
const SCOPES = ['https://www.googleapis.com/auth/youtube.readonly', 'https://www.googleapis.com/auth/yt-analytics.readonly'];
type Stored = { refresh_token_encrypted: string; channel_id: string; snapshot: unknown; synced_at: Date | null };
type OAuthResponse = { access_token?: string; refresh_token?: string; scope?: string; error?: string };
type ChannelResponse = { items?: { id: string; snippet?: { title?: string }; statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean }; contentDetails?: { relatedPlaylists?: { uploads?: string } } }[] };
type VideoResponse = { items?: { id: string; snippet?: { title?: string; publishedAt?: string; thumbnails?: { default?: { url?: string } } }; statistics?: { viewCount?: string; likeCount?: string; commentCount?: string }; contentDetails?: { duration?: string } }[] };
type Report = { columnHeaders?: { name: string }[]; rows?: (string | number)[][] };

export function encrypt(token: string, secret: string): string {
  const key = createHash('sha256').update(`youtube-token:${secret}`).digest();
  const iv = randomBytes(12); const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((v) => v.toString('base64url')).join('.');
}
export function decrypt(value: string, secret: string): string {
  const [iv, tag, data] = value.split('.');
  if (!iv || !tag || !data) throw new Error('저장된 인증 정보를 읽을 수 없습니다. 다시 연결해 주세요.');
  const key = createHash('sha256').update(`youtube-token:${secret}`).digest();
  const cipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'));
  cipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([cipher.update(Buffer.from(data, 'base64url')), cipher.final()]).toString('utf8');
}
async function request<T>(url: URL | string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try { response = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) }); }
  catch { throw new ServiceUnavailableException('Google API에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.'); }
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: { message?: unknown } } | null;
    const message = typeof body?.error?.message === 'string' ? body.error.message.slice(0, 300) : '';
    throw new ServiceUnavailableException(`Google API 요청에 실패했습니다 (HTTP ${response.status}). ${message}`);
  }
  return response.json() as Promise<T>;
}
function rows(report: Report) {
  const names = report.columnHeaders?.map((h) => h.name) ?? [];
  return (report.rows ?? []).map((row) => Object.fromEntries(names.map((name, i) => [name, row[i]])));
}

@Injectable()
export class YoutubeService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(YoutubeService.name);
  private timer?: NodeJS.Timeout;
  private running = false;
  private lastError: string | null = null;
  constructor(private readonly config: ConfigService<Env, true>, private readonly prisma: PrismaService) {}
  private settings() {
    const client = this.config.get('YOUTUBE_CLIENT_ID', { infer: true });
    const secret = this.config.get('YOUTUBE_CLIENT_SECRET', { infer: true });
    const redirect = this.config.get('YOUTUBE_REDIRECT_URI', { infer: true });
    const key = this.config.get('ADMIN_SESSION_SECRET', { infer: true });
    if (!client || !secret || !redirect || !key) throw new ServiceUnavailableException('유튜브 연결 설정이 아직 완료되지 않았습니다.');
    return { client, secret, redirect, key };
  }
  onApplicationBootstrap() {
    if (!this.config.get('YOUTUBE_CLIENT_ID', { infer: true })) return;
    const run = () => { void this.stored().then((record) => record ? this.sync() : undefined).catch(() => this.logger.warn('유튜브 동기화 실패. 관리실에서 연결 상태를 확인하세요.')); };
    this.timer = setInterval(run, 6 * 3_600_000); this.timer.unref(); run();
  }
  onApplicationShutdown() { if (this.timer) clearInterval(this.timer); }
  private async stored() {
    const records = await this.prisma.$queryRaw<Stored[]>`SELECT refresh_token_encrypted, channel_id, snapshot, synced_at FROM youtube_connection WHERE id = 1`;
    return records[0] ?? null;
  }
  async status() {
    const configured = Boolean(this.config.get('YOUTUBE_CLIENT_ID', { infer: true }) && this.config.get('YOUTUBE_CLIENT_SECRET', { infer: true }) && this.config.get('YOUTUBE_REDIRECT_URI', { infer: true }) && this.config.get('ADMIN_SESSION_SECRET', { infer: true }));
    if (!configured) return { configured: false, connected: false, snapshot: null, syncedAt: null, lastError: null, running: false };
    const record = await this.stored();
    return { configured, connected: !!record, snapshot: record?.snapshot ?? null, syncedAt: record?.synced_at ?? null, lastError: this.lastError, running: this.running };
  }
  authUrl(state: string) {
    if (!/^[a-f0-9]{64}$/.test(state)) throw new BadRequestException('연결 요청이 올바르지 않습니다.');
    const { client, redirect } = this.settings();
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    const values = { client_id: client, redirect_uri: redirect, response_type: 'code', scope: SCOPES.join(' '), access_type: 'offline', prompt: 'consent', state };
    for (const [k, v] of Object.entries(values)) url.searchParams.set(k, v);
    return { url: url.toString() };
  }
  private token(params: Record<string, string>) {
    return request<OAuthResponse>('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params) });
  }
  async connect(code: string) {
    if (!code || code.length > 2048) throw new BadRequestException('인증 코드가 올바르지 않습니다.');
    const { client, secret, redirect, key } = this.settings();
    const result = await this.token({ code, client_id: client, client_secret: secret, redirect_uri: redirect, grant_type: 'authorization_code' });
    if (!result.access_token || !result.refresh_token || !SCOPES.every((scope) => result.scope?.split(' ').includes(scope))) throw new BadRequestException('필요한 읽기 권한을 받지 못했습니다. 다시 연결해 주세요.');
    const channel = await this.data<ChannelResponse>('channels', { part: 'id', mine: 'true' }, result.access_token);
    if (!channel.items?.some((c) => c.id === CHANNEL)) throw new BadRequestException('위시윈드 채널이 아닙니다. 올바른 채널을 선택해 다시 연결해 주세요.');
    const encrypted = encrypt(result.refresh_token, key);
    await this.prisma.$executeRaw`INSERT INTO youtube_connection (id, refresh_token_encrypted, channel_id) VALUES (1, ${encrypted}, ${CHANNEL}) ON CONFLICT (id) DO UPDATE SET refresh_token_encrypted = EXCLUDED.refresh_token_encrypted, channel_id = EXCLUDED.channel_id, snapshot = NULL, synced_at = NULL`;
    void this.sync().catch(() => undefined);
    return { ok: true };
  }
  async disconnect() {
    const saved = await this.stored();
    if (saved) {
      const refresh = decrypt(saved.refresh_token_encrypted, this.settings().key);
      const response = await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: refresh }), signal: AbortSignal.timeout(20_000) });
      if (!response.ok && response.status !== 400) throw new ServiceUnavailableException('Google 연결을 해제하지 못했습니다. 잠시 후 다시 시도해 주세요.');
      await this.prisma.$executeRaw`DELETE FROM youtube_connection WHERE id = 1`;
    }
    this.lastError = null;
    return { ok: true };
  }
  private data<T>(endpoint: string, params: Record<string, string>, token: string) {
    const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    return request<T>(url, { headers: { Authorization: `Bearer ${token}` } });
  }
  private report(token: string, params: Record<string, string>) {
    const url = new URL('https://youtubeanalytics.googleapis.com/v2/reports');
    for (const [k, v] of Object.entries({ ids: `channel==${CHANNEL}`, ...params })) url.searchParams.set(k, v);
    return request<Report>(url, { headers: { Authorization: `Bearer ${token}` } }).catch((error: unknown) => { throw new ServiceUnavailableException(`보고서 ${params.dimensions ?? '전체'}: ${error instanceof Error ? error.message : '요청 실패'}`); });
  }
  async sync() {
    if (this.running) throw new BadRequestException('이미 수집 중입니다.');
    this.running = true; this.lastError = null;
    try {
      const { client, secret, key } = this.settings(); const stored = await this.stored();
      if (!stored) throw new BadRequestException('먼저 유튜브 채널을 연결해 주세요.');
      const refresh = decrypt(stored.refresh_token_encrypted, key);
      const result = await this.token({ client_id: client, client_secret: secret, refresh_token: refresh, grant_type: 'refresh_token' });
      if (!result.access_token) throw new Error('Google 인증을 갱신하지 못했습니다. 다시 연결해 주세요.');
      const token = result.access_token;
      const channels = await this.data<ChannelResponse>('channels', { part: 'snippet,statistics,contentDetails', id: CHANNEL }, token);
      const channel = channels.items?.[0]; const uploads = channel?.contentDetails?.relatedPlaylists?.uploads;
      if (!channel || !uploads) throw new Error('채널 정보를 읽지 못했습니다.');
      const playlist = await this.data<{ items?: { contentDetails?: { videoId?: string } }[] }>('playlistItems', { part: 'contentDetails', playlistId: uploads, maxResults: '50' }, token);
      const ids = (playlist.items ?? []).flatMap((x) => x.contentDetails?.videoId ? [x.contentDetails.videoId] : []);
      const videos = ids.length ? (await this.data<VideoResponse>('videos', { part: 'snippet,statistics,contentDetails', id: ids.join(',') }, token)).items ?? [] : [];
      const end = new Date(); const start = new Date(end.getTime() - 29 * 86_400_000);
      const period = { startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10) };
      const totals = await this.report(token, { ...period, metrics: 'views,estimatedMinutesWatched,subscribersGained,subscribersLost' });
      const byVideo = await this.report(token, { ...period, dimensions: 'video', metrics: 'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage', sort: '-views', maxResults: '100' });
      const byType = await this.report(token, { ...period, dimensions: 'creatorContentType', metrics: 'views,estimatedMinutesWatched' });
      const daily = await this.report(token, { ...period, dimensions: 'day', metrics: 'views', sort: 'day' }).then(rows).catch(() => null);
      const countries = await this.report(token, { ...period, dimensions: 'country', metrics: 'views', sort: '-views', maxResults: '10' }).then(rows).catch(() => null);
      const demographics = await this.report(token, { ...period, dimensions: 'ageGroup,gender', metrics: 'viewerPercentage' }).then(rows).catch(() => null);
      const snapshot = { daily, countries, demographics, channel: { title: channel.snippet?.title ?? 'Wishwind', subscribers: channel.statistics?.hiddenSubscriberCount ? null : channel.statistics?.subscriberCount ?? null }, period, totals: rows(totals)[0] ?? null, byVideo: rows(byVideo), byType: rows(byType), videos };
      await this.prisma.$executeRaw`UPDATE youtube_connection SET snapshot = ${JSON.stringify(snapshot)}::jsonb, synced_at = now() WHERE id = 1`;
      return { ok: true };
    } catch (error) {
      this.lastError = error instanceof BadRequestException || error instanceof ServiceUnavailableException ? error.message : '유튜브 데이터를 가져오지 못했습니다. 연결과 서버 설정을 확인해 주세요.';
      throw error;
    } finally { this.running = false; }
  }
}

@Controller('admin/youtube')
@UseGuards(AdminGuard)
export class YoutubeController {
  constructor(private readonly youtube: YoutubeService) {}
  @Get() status() { return this.youtube.status(); }
  @Get('auth-url') authUrl(@Query('state') state: string) { return this.youtube.authUrl(state ?? ''); }
  @Post('connect') connect(@Body() body: { code?: unknown }) { return this.youtube.connect(typeof body?.code === 'string' ? body.code : ''); }
  @Post('sync') sync() { return this.youtube.sync(); }
  @Delete('connection') disconnect() { return this.youtube.disconnect(); }
}
