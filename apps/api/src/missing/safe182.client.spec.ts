import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { Safe182Client } from './safe182.client.js';

const config = { get: (key: string) => key === 'SAFE182_ESNTL_ID' ? 'test-id' : 'test-key' } as unknown as ConfigService<Env, true>;
const ok = () => new Response(JSON.stringify({ result: '00', totalCount: 0, list: [] }), { status: 200 });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('안전Dream 일시 오류 재시도', () => {
  it('연결 실패 후 재시도에 성공하면 결과를 반환함', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockRejectedValueOnce(new TypeError('fetch failed', { cause: { code: 'ECONNRESET' } })).mockResolvedValueOnce(ok());
    vi.stubGlobal('fetch', fetchMock);
    const result = new Safe182Client(config).fetchAll();
    await vi.runAllTimersAsync();
    await expect(result).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it('서버 오류는 재시도하지만 인증 관련 HTTP 오류는 재시도하지 않음', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response('', { status: 503 })).mockResolvedValueOnce(new Response('', { status: 403 }));
    vi.stubGlobal('fetch', fetchMock);
    const result = new Safe182Client(config).fetchAll();
    const assertion = expect(result).rejects.toThrow('안전Dream API 응답 403');
    await vi.runAllTimersAsync();
    await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
