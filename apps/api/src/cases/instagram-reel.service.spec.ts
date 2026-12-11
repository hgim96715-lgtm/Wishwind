import { afterEach, describe, expect, it, vi } from 'vitest';
import { InstagramReelService } from './instagram-reel.service.js';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import type { PrismaService } from '../prisma/prisma.service.js';

afterEach(() => vi.restoreAllMocks());
function service() {
  const config = { get: (key: string) => ({ INSTAGRAM_ACCESS_TOKEN: 'test-token', INSTAGRAM_API_MODE: 'instagram', INSTAGRAM_ACCOUNT_USERNAME: 'wishwind.log' } as Record<string, string>)[key] };
  const prisma = { instagramPost: { findUnique: vi.fn().mockResolvedValue({ caseSlug: 'case-one' }) }, case: { findFirst: vi.fn().mockResolvedValue({ slug: 'case-one', title: '사건 하나' }) } };
  return { instance: new InstagramReelService(config as unknown as ConfigService<Env, true>, prisma as unknown as PrismaService), prisma };
}

describe('latest Instagram reel', () => {
  it('selects latest reel, attaches only the published matching case, and caches the request', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ data: [
      { id: '101', timestamp: '2026-12-01T00:00:00Z', media_product_type: 'REELS', media_type: 'VIDEO', media_url: 'https://scontent.cdninstagram.com/a', permalink: 'https://www.instagram.com/reel/old/' },
      { id: '102', caption: '새 영상\n본문', timestamp: '2026-12-02T00:00:00Z', media_product_type: 'REELS', media_type: 'VIDEO', media_url: 'https://video.fbcdn.net/b', permalink: 'https://www.instagram.com/reel/new/' },
    ] }), { status: 200 }));
    const { instance, prisma } = service();
    const result = await instance.latest();
    expect(result).toMatchObject({ id: '102', title: '새 영상', caseSlug: 'case-one', caseTitle: '사건 하나' });
    expect(prisma.instagramPost.findUnique).toHaveBeenCalledWith({ where: { instagramMediaId: '102' }, select: { caseSlug: true } });
    expect(prisma.case.findFirst).toHaveBeenCalledWith({ where: { slug: 'case-one', isPublished: true }, select: { slug: true, title: true } });
    await instance.latest();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('rejects untrusted video URLs instead of returning them publicly', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ data: [{ id: '12', timestamp: '2026-12-02T00:00:00Z', media_product_type: 'REELS', media_type: 'VIDEO', media_url: 'https://evil.example/video', permalink: 'https://www.instagram.com/reel/example/' }] }), { status: 200 }));
    await expect(service().instance.latest()).rejects.toThrow('Instagram reel unavailable');
  });
  it('does not invent a case when no matching post exists', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ data: [{ id: '12', timestamp: '2026-12-02T00:00:00Z', media_product_type: 'REELS', media_type: 'VIDEO', media_url: 'https://video.fbcdn.net/video', permalink: 'https://www.instagram.com/reel/example/' }] }), { status: 200 }));
    const { instance, prisma } = service();
    prisma.instagramPost.findUnique.mockResolvedValue(null);
    expect(await instance.latest()).toMatchObject({ caseSlug: null, caseTitle: null });
    expect(prisma.case.findFirst).not.toHaveBeenCalled();
  });
  it('gives play links only for the requested reels and shares one fetch with latest()', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ data: [
      { id: '201', timestamp: '2026-12-01T00:00:00Z', media_product_type: 'REELS', media_type: 'VIDEO', media_url: 'https://video.fbcdn.net/a', permalink: 'https://www.instagram.com/reel/a/' },
      { id: '202', timestamp: '2026-12-02T00:00:00Z', media_product_type: 'REELS', media_type: 'VIDEO', media_url: 'https://evil.example/b', permalink: 'https://www.instagram.com/reel/b/' },
      { id: '203', timestamp: '2026-12-03T00:00:00Z', media_product_type: 'REELS', media_type: 'VIDEO', media_url: 'https://video.fbcdn.net/c', permalink: 'https://www.instagram.com/reel/c/' },
    ] }), { status: 200 }));
    const { instance } = service();
    const links = await instance.links(['201', '202', '999']);
    expect(links.get('201')).toEqual({ videoUrl: 'https://video.fbcdn.net/a', thumbnailUrl: null, permalink: 'https://www.instagram.com/reel/a/' });
    expect(links.get('202')).toMatchObject({ videoUrl: null, permalink: 'https://www.instagram.com/reel/b/' });
    expect(links.has('203')).toBe(false);
    expect(links.has('999')).toBe(false);
    await instance.latest();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('returns no links instead of failing the case list when Instagram is down', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 500 }));
    expect((await service().instance.links(['1'])).size).toBe(0);
  });
});
