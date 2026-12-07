import type { AdminLoginAttemptsRepository } from './admin-login-attempts.repository.js';
import { createHmac } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { AdminAuthController } from './admin-auth.controller.js';
import { AdminLoginLimitRepository } from './admin-login-limit.repository.js';

const proxySecret = 'p'.repeat(32);
const password = 'test-password-123';

function setup() {
  const values: Record<string, string> = { ADMIN_PASSWORD: password, ADMIN_SESSION_SECRET: 's'.repeat(32), ADMIN_PROXY_SECRET: proxySecret };
  const config = { get: (key: string) => values[key] } as unknown as ConfigService<any, true>;
  const limits = { reserve: vi.fn().mockResolvedValue(true), reset: vi.fn().mockResolvedValue(undefined) };
  return { controller: new AdminAuthController(config, limits as unknown as AdminLoginLimitRepository, { record: async () => {} } as unknown as AdminLoginAttemptsRepository), limits };
}

describe('admin login proxy identity', () => {
  it('서명이 없거나 위조된 IP는 같은 비신뢰 제한 대상으로 처리함', async () => {
    const { controller, limits } = setup();
    await expect(controller.login({ password: 'wrong' }, '1.2.3.4', 'bad')).rejects.toThrow();
    await expect(controller.login({ password: 'wrong' }, '9.8.7.6', undefined)).rejects.toThrow();
    expect(limits.reserve.mock.calls[0][0]).toBe(limits.reserve.mock.calls[1][0]);
  });

  it('서명된 IP는 다른 IP와 구분하고 성공하면 제한을 초기화함', async () => {
    const { controller, limits } = setup();
    const ip = '1.2.3.4';
    const signature = createHmac('sha256', proxySecret).update(ip).digest('hex');
    await controller.login({ password }, ip, signature);
    expect(limits.reset).toHaveBeenCalledWith(limits.reserve.mock.calls[0][0]);
    await expect(controller.login({ password: 'wrong' }, ip, 'invalid')).rejects.toThrow();
    expect(limits.reserve.mock.calls[0][0]).not.toBe(limits.reserve.mock.calls[1][0]);
  });

  it('제한을 넘으면 올바른 비밀번호도 거부함', async () => {
    const { controller, limits } = setup();
    limits.reserve.mockResolvedValue(false);
    await expect(controller.login({ password }, undefined, undefined)).rejects.toMatchObject({ status: 429 });
    expect(limits.reset).not.toHaveBeenCalled();
  });
});
