import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Env } from '../config/env.js';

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

@Injectable()
export class InstagramReelService {
  private cached: { value: Reel | null; until: number } | null = null;
  private inflight: Promise<Reel | null> | null = null;
  constructor(private readonly config: ConfigService<Env, true>, private readonly prisma: PrismaService) {}

  async latest(): Promise<Reel | null> {
    if (this.cached && this.cached.until > Date.now()) return this.cached.value;
    if (!this.inflight) this.inflight = this.read().then((value) => {
      this.cached = { value, until: Date.now() + 5 * 60_000 };
      return value;
    }).finally(() => { this.inflight = null; });
    return this.inflight;
  }

  private async read(): Promise<Reel | null> {
    const token = this.config.get('INSTAGRAM_ACCESS_TOKEN', { infer: true });
    if (!token) throw new ServiceUnavailableException('Instagram not configured');
    const unified = this.config.get('INSTAGRAM_API_MODE', { infer: true }) === 'unified';
    const host = unified ? 'graph.facebook.com' : 'graph.instagram.com';
    const get = async (path: string, fields: string) => {
      const url = new URL(`https://${host}/v27.0/${path}`);
      url.searchParams.set('fields', fields); url.searchParams.set('limit', '100');
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error('Instagram API unavailable');
      return res.json() as Promise<{ data?: unknown }>;
    };
    try {
      let path = 'me/media';
      if (unified) {
        const accounts = await get('me/assigned_instagram_accounts', 'id,username');
        const name = this.config.get('INSTAGRAM_ACCOUNT_USERNAME', { infer: true }).toLowerCase();
        const matches = Array.isArray(accounts.data) ? (accounts.data as { id?: string; username?: string }[]).filter((a) => a.username?.toLowerCase() === name && /^\d+$/.test(a.id ?? '')) : [];
        if (matches.length !== 1) throw new Error('Instagram account unavailable');
        path = `${matches[0].id}/media`;
      }
      const response = await get(path, 'id,caption,timestamp,media_type,media_product_type,media_url,thumbnail_url,permalink');
      if (!Array.isArray(response.data)) throw new Error('Instagram response invalid');
      const media = (response.data as Media[]).filter((m) => m.media_product_type === 'REELS' && m.media_type === 'VIDEO' && /^\d+$/.test(m.id ?? '') && Number.isFinite(Date.parse(m.timestamp ?? ''))).sort((a, b) => Date.parse(b.timestamp!) - Date.parse(a.timestamp!));
      const m = media[0];
      if (!m) return null;
      const videoUrl = safeUrl(m.media_url, ['cdninstagram.com', 'fbcdn.net']);
      const permalink = safeUrl(m.permalink, ['instagram.com']);
      if (!videoUrl || !permalink) throw new Error('Instagram video unavailable');
      const thumbnailUrl = safeUrl(m.thumbnail_url, ['cdninstagram.com', 'fbcdn.net']);
      const post = await this.prisma.instagramPost.findUnique({ where: { instagramMediaId: m.id }, select: { caseSlug: true } });
      const linked = post?.caseSlug ? await this.prisma.case.findFirst({ where: { slug: post.caseSlug, isPublished: true }, select: { slug: true, title: true } }) : null;
      return { id: m.id!, title: m.caption?.trim().split('\n').find(Boolean)?.slice(0, 120) || 'Instagram Reel', videoUrl, thumbnailUrl, permalink, postedAt: m.timestamp!, caseSlug: linked?.slug ?? null, caseTitle: linked?.title ?? null };
    } catch { throw new ServiceUnavailableException('Instagram reel unavailable'); }
  }
}
