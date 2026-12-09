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
});
