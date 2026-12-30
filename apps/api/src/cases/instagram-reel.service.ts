import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Env } from '../config/env.js';
import { caseSlugsInCaption } from './reel-case-link.js';

type Media = { id?: string; caption?: string; timestamp?: string; media_product_type?: string; media_type?: string; media_url?: string; thumbnail_url?: string; permalink?: string };
type Reel = { id: string; title: string; videoUrl: string; thumbnailUrl: string | null; permalink: string; postedAt: string; caseSlug: string | null; caseTitle: string | null };

function safeUrl(value: unknown, hosts: readonly string[]): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !hosts.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`))) return null;
    return url.href;
  } catch { return null; }
}

export type ReelLink = { videoUrl: string | null; thumbnailUrl: string | null; permalink: string };

@Injectable()
export class InstagramReelService {
  private cached: { value: Reel | null; until: number } | null = null;
  private inflight: Promise<Reel | null> | null = null;
  private media: { value: Media[]; until: number } | null = null;
  private mediaInflight: Promise<Media[]> | null = null;
  constructor(private readonly config: ConfigService<Env, true>, private readonly prisma: PrismaService) {}

  async latest(): Promise<Reel | null> {
    if (this.cached && this.cached.until > Date.now()) return this.cached.value;
    if (!this.inflight) this.inflight = this.read().then((value) => {
      this.cached = { value, until: Date.now() + 5 * 60_000 };
      return value;
    }).finally(() => { this.inflight = null; });
    return this.inflight;
  }

  /** 릴스 id별 재생 주소·인스타 링크. '영상으로 다룬 사건' 카드의 재생 버튼에 씀. 못 읽으면 빈 목록 (카드는 사건 기록만 보여 줌) */
  async links(ids: readonly string[]): Promise<Map<string, ReelLink>> {
    const result = new Map<string, ReelLink>();
    if (ids.length === 0 || !this.config.get('INSTAGRAM_ACCESS_TOKEN', { infer: true })) return result;
    let media: Media[];
    try { media = await this.reels(); } catch { return result; }
    const wanted = new Set(ids);
    for (const m of media) {
      if (!wanted.has(m.id!)) continue;
      const permalink = safeUrl(m.permalink, ['instagram.com']);
      if (!permalink) continue;
      result.set(m.id!, { videoUrl: safeUrl(m.media_url, ['cdninstagram.com', 'fbcdn.net']), thumbnailUrl: safeUrl(m.thumbnail_url, ['cdninstagram.com', 'fbcdn.net']), permalink });
    }
    return result;
  }

  /** 계정의 최근 릴스(최신순). 5분 동안 재사용 */
  private reels(): Promise<Media[]> {
    if (this.media && this.media.until > Date.now()) return Promise.resolve(this.media.value);
    if (!this.mediaInflight) this.mediaInflight = this.fetchReels().then((value) => {
      this.media = { value, until: Date.now() + 5 * 60_000 };
      return value;
    }).finally(() => { this.mediaInflight = null; });
    return this.mediaInflight;
  }

  private async fetchReels(): Promise<Media[]> {
    const token = this.config.get('INSTAGRAM_ACCESS_TOKEN', { infer: true });
    if (!token) throw new ServiceUnavailableException('Instagram not configured');
    const unified = this.config.get('INSTAGRAM_API_MODE', { infer: true }) === 'unified';
    const host = unified ? 'graph.facebook.com' : 'graph.instagram.com';
    const get = async (path: string, fields: string, after?: string) => {
      const url = new URL(`https://${host}/v27.0/${path}`);
      url.searchParams.set('fields', fields); url.searchParams.set('limit', '100');
      if (after) url.searchParams.set('after', after);
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error('Instagram API unavailable');
      return res.json() as Promise<{ data?: unknown; paging?: { cursors?: { after?: string }; next?: string } }>;
    };
    let path = 'me/media';
    if (unified) {
      const accounts = await get('me/assigned_instagram_accounts', 'id,username');
      const name = this.config.get('INSTAGRAM_ACCOUNT_USERNAME', { infer: true }).toLowerCase();
      const matches = Array.isArray(accounts.data) ? (accounts.data as { id?: string; username?: string }[]).filter((a) => a.username?.toLowerCase() === name && /^\d+$/.test(a.id ?? '')) : [];
      if (matches.length !== 1) throw new Error('Instagram account unavailable');
      path = `${matches[0].id}/media`;
    }
    // 한 번에 몇 편만 주므로 다음 쪽을 이어 받음 (오래된 릴스도 사건과 이어지게, 최대 5쪽)
    const all: Media[] = [];
    let after: string | undefined;
    for (let page = 0; page < 5; page++) {
      const response = await get(path, 'id,caption,timestamp,media_type,media_product_type,media_url,thumbnail_url,permalink', after);
      if (!Array.isArray(response.data)) throw new Error('Instagram response invalid');
      all.push(...(response.data as Media[]));
      after = response.paging?.next ? response.paging.cursors?.after : undefined;
      if (!after) break;
    }
    return all.filter((m) => m.media_product_type === 'REELS' && m.media_type === 'VIDEO' && /^\d+$/.test(m.id ?? '') && Number.isFinite(Date.parse(m.timestamp ?? ''))).sort((a, b) => Date.parse(b.timestamp!) - Date.parse(a.timestamp!));
  }

  private async read(): Promise<Reel | null> {
    try {
      const media = await this.reels();
      const m = media[0];
      if (!m) return null;
      const videoUrl = safeUrl(m.media_url, ['cdninstagram.com', 'fbcdn.net']);
      const permalink = safeUrl(m.permalink, ['instagram.com']);
      if (!videoUrl || !permalink) throw new Error('Instagram video unavailable');
      const thumbnailUrl = safeUrl(m.thumbnail_url, ['cdninstagram.com', 'fbcdn.net']);
      const post = await this.prisma.instagramPost.findUnique({ where: { instagramMediaId: m.id }, select: { caseSlug: true } });
      // 기록이 아직 없거나 사건을 안 골랐으면 캡션에 적힌 사건 주소로 연결함 (올린 직후에도 '사건 기록 펼쳐 보기'가 뜨도록)
      const slugs = post?.caseSlug ? [post.caseSlug] : caseSlugsInCaption(m.caption);
      const linked = slugs.length ? await this.prisma.case.findFirst({ where: { slug: { in: slugs }, isPublished: true }, select: { slug: true, title: true } }) : null;
      return { id: m.id!, title: m.caption?.trim().split('\n').find(Boolean)?.slice(0, 120) || 'Instagram Reel', videoUrl, thumbnailUrl, permalink, postedAt: m.timestamp!, caseSlug: linked?.slug ?? null, caseTitle: linked?.title ?? null };
    } catch { throw new ServiceUnavailableException('Instagram reel unavailable'); }
  }
}
