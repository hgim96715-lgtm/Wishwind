import { BadRequestException, ConflictException, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { InstagramAccountRepository } from './instagram-account.repository.js';
import { caseSlugsInCaption } from '../../cases/reel-case-link.js';

const METRICS = ['views', 'reach', 'likes', 'saved', 'shares', 'ig_reels_avg_watch_time', 'reels_skip_rate'] as const;
type Metric = typeof METRICS[number];
type Media = { id: string; caption?: string; timestamp: string; media_product_type: string; permalink?: string };
type Insight = { name: string; values?: { value?: unknown }[]; total_value?: { value?: unknown } };

/** Meta의 빈 값은 0이 아니다. 사용 가능한 숫자만 저장한다. */
export function parseMetrics(data: Insight[]): Partial<Record<Metric, number>> {
  const result: Partial<Record<Metric, number>> = {};
  for (const item of data) {
    if (!METRICS.includes(item.name as Metric)) continue;
    const value = item.values?.[0]?.value ?? item.total_value?.value;
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) result[item.name as Metric] = value;
  }
  return result;
}

type FollowerActivity = { follows: number | null; unfollows: number | null; since: string; until: string };
export function parseFollowerActivity(data: unknown, since: string, until: string): FollowerActivity | null {
  if (!Array.isArray(data)) return null;
  const metric = data.find((item: { name?: string }) => item?.name === 'follows_and_unfollows');
  const breakdowns = metric?.total_value?.breakdowns;
  if (!Array.isArray(breakdowns)) return null;
  let follows: number | null = null, unfollows: number | null = null;
  for (const breakdown of breakdowns) {
    if (!Array.isArray(breakdown.dimension_keys) || breakdown.dimension_keys.length !== 1 || breakdown.dimension_keys[0] !== 'follow_type' || !Array.isArray(breakdown.results)) continue;
    for (const result of breakdown.results) {
      if (!Array.isArray(result.dimension_values) || result.dimension_values.length !== 1 || !Number.isSafeInteger(result.value) || result.value < 0) continue;
      if (result.dimension_values[0] === 'FOLLOWER') follows = result.value;
      if (result.dimension_values[0] === 'NON_FOLLOWER') unfollows = result.value;
    }
  }
  return follows === null && unfollows === null ? null : { follows, unfollows, since, until };
}

@Injectable()
export class InstagramSyncService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(InstagramSyncService.name);
  private timer?: NodeJS.Timeout;
  private running = false;
  private lastResult: { at: string; updated: number; created: number; skipped: number; failed: number } | null = null;
  private lastError: string | null = null;
  private accountError: string | null = null;

  constructor(private readonly config: ConfigService<Env, true>, private readonly prisma: PrismaService, private readonly accountRepo: InstagramAccountRepository) {}

  onApplicationBootstrap() {
    if (!this.config.get('INSTAGRAM_SYNC_ENABLED', { infer: true }) || !this.config.get('INSTAGRAM_ACCESS_TOKEN', { infer: true })) return;
    const run = () => void this.sync().catch(() => this.logger.warn('인스타 동기화 실패. 관리실의 연결 상태를 확인하세요.'));
    this.timer = setInterval(run, this.config.get('INSTAGRAM_SYNC_INTERVAL_HOURS', { infer: true }) * 3_600_000);
    this.timer.unref();
    run();
  }

  onApplicationShutdown() { if (this.timer) clearInterval(this.timer); }

  async status() {
    const [account, history] = await Promise.all([this.accountRepo.get().catch(() => null), this.accountRepo.history().catch(() => [])]);
    return { account, history, accountError: this.accountError, configured: !!this.config.get('INSTAGRAM_ACCESS_TOKEN', { infer: true }), enabled: this.config.get('INSTAGRAM_SYNC_ENABLED', { infer: true }), running: this.running, lastResult: this.lastResult, lastError: this.lastError };
  }

  async bind(postId: string, link: string) {
    if (!this.config.get('INSTAGRAM_ACCESS_TOKEN', { infer: true })) throw new BadRequestException('Instagram 액세스 토큰이 설정되지 않았습니다.');
    let url: URL;
    try { url = new URL(link); } catch { throw new BadRequestException('올바른 릴스 링크를 입력하세요.'); }
    const shortcode = url.pathname.match(/^\/(?:[A-Za-z0-9._]+\/)?reel\/([A-Za-z0-9_-]+)\/?$/)?.[1];
    if (url.protocol !== 'https:' || !['instagram.com', 'www.instagram.com'].includes(url.hostname) || !shortcode) throw new BadRequestException('instagram.com/reel/ 형식의 링크를 입력하세요.');
    // 최근 몇 편만 한 쪽에 오므로 다음 쪽까지 찾아봄 (최대 5쪽)
    const path = await this.mediaPath();
    const items: Media[] = [];
    let after: string | undefined;
    for (let page = 0; page < 5; page++) {
      const body = await this.get(path, { fields: 'id,permalink,media_product_type', limit: '100', ...(after ? { after } : {}) }) as { data?: Media[]; paging?: { cursors?: { after?: string }; next?: string } };
      items.push(...(body.data ?? []));
      after = body.paging?.next ? body.paging.cursors?.after : undefined;
      if (!after) break;
    }
    const match = items.find((item) => item.media_product_type === 'REELS' && item.permalink && new URL(item.permalink).pathname.match(/\/reel\/([A-Za-z0-9_-]+)\/?$/)?.[1] === shortcode);
    if (!match) throw new BadRequestException('연결된 계정의 최근 릴스에서 해당 링크를 찾지 못했습니다.');
    const post = await this.prisma.instagramPost.findUnique({ where: { id: postId } });
    if (!post || post.kind !== 'REEL') throw new BadRequestException('릴스 기록을 찾지 못했습니다.');
    if (post.instagramMediaId && post.instagramMediaId !== match.id) throw new ConflictException('이미 다른 릴스에 연결된 기록입니다.');
    const linked = await this.prisma.instagramPost.findUnique({ where: { instagramMediaId: match.id } });
    if (linked && linked.id !== postId) throw new ConflictException('이미 다른 기록에 연결된 릴스입니다.');
    await this.prisma.instagramPost.update({ where: { id: postId }, data: { instagramMediaId: match.id } });
    return { ok: true };
  }

  private async get(path: string, params: Record<string, string> = {}): Promise<unknown> {
    const host = this.config.get('INSTAGRAM_API_MODE', { infer: true }) === 'unified' ? 'graph.facebook.com' : 'graph.instagram.com';
    const url = new URL(`https://${host}/v27.0/${path}`);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    const token = this.config.get('INSTAGRAM_ACCESS_TOKEN', { infer: true });
    let response: Response;
    try {
      response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15_000) });
    } catch { throw new Error('Instagram 서버에 연결하지 못했습니다.'); }
    if (!response.ok) throw new Error(`Instagram API 요청 실패 (HTTP ${response.status}). 토큰과 권한을 확인하세요.`);
    return response.json();
  }

  private async mediaPath(): Promise<string> {
    if (this.config.get('INSTAGRAM_API_MODE', { infer: true }) !== 'unified') return 'me/media';
    const response = await this.get('me/assigned_instagram_accounts', { fields: 'id,username', limit: '100' }) as { data?: { id?: string; username?: string }[] };
    if (!Array.isArray(response.data)) throw new Error('연결된 Instagram 계정 목록을 읽을 수 없습니다.');
    const username = this.config.get('INSTAGRAM_ACCOUNT_USERNAME', { infer: true }).toLowerCase();
    const accounts = response.data.filter((account) => account.username?.toLowerCase() === username && /^\d+$/.test(account.id ?? ''));
    if (accounts.length !== 1) throw new Error('설정된 Instagram 계정이 연결된 자산에 없습니다. Meta에서 계정과 권한을 확인하세요.');
    return `${accounts[0].id}/media`;
  }

  async sync() {
    if (!this.config.get('INSTAGRAM_ACCESS_TOKEN', { infer: true })) throw new BadRequestException('Instagram 액세스 토큰이 설정되지 않았습니다.');
    if (this.running) throw new ConflictException('이미 동기화 중입니다.');
    this.running = true;
    this.lastError = null;
    try {
      const mediaPath = await this.mediaPath();
      const accountPath = mediaPath.slice(0, -'/media'.length);
      this.accountError = null;
      try {
        const account = await this.get(accountPath, { fields: 'followers_count' }) as { followers_count?: unknown };
        if (typeof account.followers_count !== 'number' || !Number.isSafeInteger(account.followers_count) || account.followers_count < 0 || account.followers_count > 2_147_483_647) throw new Error('팔로워 수를 제공받지 못했습니다.');
        const until = Math.floor(Date.now() / 1000), since = until - 30 * 86400;
        let activity: FollowerActivity | null = null;
        try {
          const insights = await this.get(`${accountPath}/insights`, { metric: 'follows_and_unfollows', period: 'day', metric_type: 'total_value', breakdown: 'follow_type', since: String(since), until: String(until) }) as { data?: unknown };
          activity = parseFollowerActivity(insights.data, new Date(since * 1000).toISOString(), new Date(until * 1000).toISOString());
        } catch { /* 개별 인사이트가 없어도 현재 팔로워 수는 저장 */ }
        await this.accountRepo.save(account.followers_count, activity);
      } catch {
        this.accountError = '팔로워 수를 수집하지 못했습니다. Meta 계정 권한과 연결 상태를 확인해 주세요.';
      }
      const body = await this.get(mediaPath, { fields: 'id,caption,timestamp,media_product_type', limit: '100' }) as { data?: Media[] };
      if (!Array.isArray(body.data)) throw new Error('Instagram 게시물 응답을 읽을 수 없습니다.');
      let created = 0, updated = 0, skipped = 0, failed = 0;
      for (const media of body.data) {
        if (media.media_product_type !== 'REELS' || !/^\d+$/.test(media.id) || !Number.isFinite(Date.parse(media.timestamp))) continue;
        const day = new Date(Date.parse(media.timestamp) + 9 * 3_600_000).toISOString().slice(0, 10);
        const postedOn = new Date(`${day}T00:00:00Z`);
        const existing = await this.prisma.instagramPost.findUnique({ where: { instagramMediaId: media.id } });
        // 같은 날짜의 수동 기록은 제목이나 날짜만으로 동일하다고 추측하지 않는다.
        if (!existing && await this.prisma.instagramPost.findFirst({ where: { postedOn, kind: 'REEL', instagramMediaId: null } })) { skipped++; continue; }
        try {
          // 올린 직후에는 인사이트가 아직 없다. 숫자가 없어도 기록은 만들어 둬야 사건 연결이 홈에 뜬다.
          let m: Partial<Record<Metric, number>> = {};
          try {
            const insights = await this.get(`${media.id}/insights`, { metric: METRICS.join(',') }) as { data?: Insight[] };
            if (Array.isArray(insights.data)) m = parseMetrics(insights.data);
          } catch { /* 인사이트는 다음 수집에서 채움 */ }
          const count = (n: number | undefined) => n !== undefined && Number.isInteger(n) && n <= 100_000_000 ? n : undefined;
          const updates = {
            views: count(m.views), reach: count(m.reach), likes: count(m.likes), saves: count(m.saved), shares: count(m.shares),
            avgWatchSec: m.ig_reels_avg_watch_time !== undefined && m.ig_reels_avg_watch_time <= 3_600_000 ? m.ig_reels_avg_watch_time / 1000 : undefined,
            skipRate: m.reels_skip_rate !== undefined && m.reels_skip_rate <= 100 ? m.reels_skip_rate : undefined,
          };
          const hasNumbers = Object.values(updates).some((v) => v !== undefined);
          // 관리실에서 직접 고른 사건은 건드리지 않고, 비어 있을 때만 캡션의 사건 주소로 채움
          const fromCaption = async () => {
            const slugs = caseSlugsInCaption(media.caption);
            if (!slugs.length) return null;
            const found = await this.prisma.case.findFirst({ where: { slug: { in: slugs }, isPublished: true }, select: { slug: true } });
            return found?.slug ?? null;
          };
          if (existing) {
            const caseSlug = existing.caseSlug ? null : await fromCaption();
            if (!hasNumbers && !caseSlug) { skipped++; continue; }
            await this.prisma.instagramPost.update({ where: { id: existing.id }, data: { ...(hasNumbers ? updates : {}), ...(caseSlug ? { caseSlug } : {}) } });
            updated++;
          } else {
            const caseSlug = await fromCaption();
            await this.prisma.instagramPost.create({ data: { ...updates, caseSlug, instagramMediaId: media.id, postedOn, kind: 'REEL', title: (media.caption?.trim().split('\n')[0] || '인스타그램 릴스').slice(0, 200), note: hasNumbers ? 'Instagram API 자동 수집. 프로필 방문·팔로워는 이 릴스에서 확인되지 않았음.' : 'Instagram API 자동 수집. 인사이트는 다음 수집에서 채웁니다.' } });
            created++;
          }
        } catch { failed++; }
      }
      this.lastResult = { at: new Date().toISOString(), created, updated, skipped, failed };
      return this.lastResult;
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : '인스타 동기화에 실패했습니다.';
      throw new BadRequestException(this.lastError);
    } finally { this.running = false; }
  }
}
