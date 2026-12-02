import { afterEach, describe, expect, it, vi } from 'vitest';
import { InstagramSyncService, parseMetrics, parseFollowerActivity } from './instagram-sync.service.js';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.js';
import type { InstagramAccountRepository } from './instagram-account.repository.js';
import type { PrismaService } from '../../prisma/prisma.service.js';

describe('Instagram insight values', () => {
  it('keeps real zeroes but omits unavailable and invalid values', () => {
    expect(parseMetrics([
      { name: 'views', values: [{ value: 113 }] },
      { name: 'likes', values: [{ value: 0 }] },
      { name: 'reach', values: [] },
      { name: 'saved', values: [{ value: null }] },
      { name: 'shares', values: [{ value: -1 }] },
      { name: 'reels_skip_rate', total_value: { value: 79.3 } },
    ])).toEqual({ views: 113, likes: 0, reels_skip_rate: 79.3 });
  });
});

describe('follower activity', () => {
  it('keeps empty results unavailable and preserves explicit zero values', () => {
    expect(parseFollowerActivity([], 'a', 'b')).toBeNull();
    expect(parseFollowerActivity([{ name: 'follows_and_unfollows', total_value: { breakdowns: [{ dimension_keys: ['follow_type'], results: [{ dimension_values: ['FOLLOWER'], value: 0 }, { dimension_values: ['NON_FOLLOWER'], value: 2 }] }] } }], 'a', 'b')).toEqual({ follows: 0, unfollows: 2, since: 'a', until: 'b' });
  });
});

describe('Instagram sync', () => {
  const accounts = { get: vi.fn(), history: vi.fn(), save: vi.fn() } as unknown as InstagramAccountRepository;
  afterEach(() => vi.unstubAllGlobals());

  it('does not overwrite a manual reel that happens to share the date', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ followers_count: 3 }) }).mockResolvedValueOnce({ ok: true, json: async () => ({ data: [] }) }).mockResolvedValueOnce({ ok: true, json: async () => ({ data: [{ id: '123', timestamp: '2026-11-28T03:00:00Z', media_product_type: 'REELS' }] }) });
    vi.stubGlobal('fetch', fetchMock);
    const post = { findUnique: vi.fn().mockResolvedValue(null), findFirst: vi.fn().mockResolvedValue({ id: 'manual' }), create: vi.fn(), update: vi.fn() };
    const config = { get: (key: string) => key === 'INSTAGRAM_ACCESS_TOKEN' ? 'token' : false } as unknown as ConfigService<Env, true>;
    const service = new InstagramSyncService(config, { instagramPost: post } as unknown as PrismaService, accounts);
    expect(await service.sync()).toMatchObject({ skipped: 1, created: 0, updated: 0 });
    expect(post.create).not.toHaveBeenCalled();
    expect(post.update).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('uses the assigned Instagram account with Unified Login', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [{ id: '456', username: 'wishwind.official' }] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ followers_count: 3 }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [] }) });
    vi.stubGlobal('fetch', fetchMock);
    const values: Record<string, unknown> = { INSTAGRAM_ACCESS_TOKEN: 'token', INSTAGRAM_API_MODE: 'unified', INSTAGRAM_ACCOUNT_USERNAME: 'wishwind.official' };
    const config = { get: (key: string) => values[key] } as unknown as ConfigService<Env, true>;
    const service = new InstagramSyncService(config, {} as PrismaService, accounts);
    expect(await service.sync()).toMatchObject({ created: 0, failed: 0 });
    expect(String(fetchMock.mock.calls[0][0])).toContain('https://graph.facebook.com/v27.0/me/assigned_instagram_accounts');
    expect(String(fetchMock.mock.calls[3][0])).toContain('https://graph.facebook.com/v27.0/456/media');
    expect(fetchMock.mock.calls[3][1].headers.Authorization).toBe('Bearer token');
  });

  it('refuses to fetch media when the configured account is not assigned', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: [{ id: '456', username: 'another_account' }] }) });
    vi.stubGlobal('fetch', fetchMock);
    const values: Record<string, unknown> = { INSTAGRAM_ACCESS_TOKEN: 'token', INSTAGRAM_API_MODE: 'unified', INSTAGRAM_ACCOUNT_USERNAME: 'wishwind.official' };
    const service = new InstagramSyncService({ get: (key: string) => values[key] } as unknown as ConfigService<Env, true>, {} as PrismaService, accounts);
    await expect(service.sync()).rejects.toThrow('설정된 Instagram 계정이 연결된 자산에 없습니다');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
