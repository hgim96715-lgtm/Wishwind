import { describe, expect, it } from 'vitest';
import { decrypt, encrypt } from './youtube.js';

describe('YouTube refresh token encryption', () => {
  const secret = 'a-long-random-admin-secret-for-tests-only';
  it('round-trips and uses a fresh IV on each encryption', () => {
    const first = encrypt('refresh-token', secret);
    const second = encrypt('refresh-token', secret);
    expect(first).not.toContain('refresh-token');
    expect(first).not.toBe(second);
    expect(decrypt(first, secret)).toBe('refresh-token');
  });
  it('rejects altered ciphertext and a different key', () => {
    const stored = encrypt('refresh-token', secret);
    const parts = stored.split('.');
    const bytes = Buffer.from(parts[2], 'base64url'); bytes[0] ^= 1;
    expect(() => decrypt(`${parts[0]}.${parts[1]}.${bytes.toString('base64url')}`, secret)).toThrow();
    expect(() => decrypt(stored, 'wrong-key')).toThrow();
  });
});

import { afterEach, vi } from 'vitest';
import { YoutubeService } from './youtube.js';

describe('YouTube OAuth connection', () => {
  const values: Record<string, string> = {
    YOUTUBE_CLIENT_ID: 'client-id', YOUTUBE_CLIENT_SECRET: 'client-secret',
    YOUTUBE_REDIRECT_URI: 'https://wishwind.vercel.app/admin/youtube/callback',
    ADMIN_SESSION_SECRET: 'a-long-random-admin-secret-for-tests-only',
  };
  const config = { get: (name: string) => values[name] };
  const prisma = { $executeRaw: vi.fn(), $queryRaw: vi.fn() };
  const service = new YoutubeService(config as never, prisma as never);
  afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });
  it('requests only read access and binds the redirect and state', () => {
    const state = 'a'.repeat(64);
    const url = new URL(service.authUrl(state).url);
    expect(url.origin).toBe('https://accounts.google.com');
    expect(url.searchParams.get('state')).toBe(state);
    expect(url.searchParams.get('redirect_uri')).toBe(values.YOUTUBE_REDIRECT_URI);
    expect(url.searchParams.get('scope')).toBe('https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly');
    expect(() => service.authUrl('bad-state')).toThrow();
  });
  it('does not save a token for a different YouTube channel', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'access', refresh_token: 'refresh', scope: 'https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [{ id: 'other-channel' }] }), { status: 200 })));
    await expect(service.connect('code')).rejects.toThrow('위시윈드 채널이 아닙니다');
    expect(prisma.$executeRaw).not.toHaveBeenCalled();
  });
});
