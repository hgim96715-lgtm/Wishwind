import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { AuthProvider } from '../generated/prisma/enums.js';
import { AccountService } from './account.service.js';
import { issueUserToken } from './user-session.js';

const secret = 'x'.repeat(40);
const input = { provider: 'google' as const, code: 'code', state: '0123456789abcdef', redirectUri: 'https://example.com/api/auth/google/callback' };

function setup(owner: string | null) {
  const create = vi.fn().mockResolvedValue({});
  const repo = { prisma: { userAccount: { create } }, findUser: vi.fn().mockResolvedValue({ id: 'user-a' }), findAccount: vi.fn().mockResolvedValue(owner ? { user: { id: owner } } : null) };
  const oauth = { userId: vi.fn().mockResolvedValue('provider-id') };
  const config = { get: (key: string) => key === 'USER_SESSION_SECRET' ? secret : 'https://example.com' };
  const service = new AccountService(repo as never, oauth as never, config as never, {} as never);
  return { service, repo, oauth, create };
}

describe('로그인 수단 연결', () => {
  it('로그인한 사용자의 인증된 수단을 연결함', async () => {
    const { service, create } = setup(null);
    await expect(service.link(input, issueUserToken('user-a', secret).token)).resolves.toEqual({ ok: true });
    expect(create).toHaveBeenCalledWith({ data: { userId: 'user-a', provider: AuthProvider.GOOGLE, providerUserId: 'provider-id' } });
  });
  it('다른 계정에 연결된 수단은 합치지 않음', async () => {
    const { service, create } = setup('user-b');
    await expect(service.link(input, issueUserToken('user-a', secret).token)).rejects.toBeInstanceOf(ConflictException);
    expect(create).not.toHaveBeenCalled();
  });
  it('인증된 세션이 없으면 소셜 인증을 시작하지 않음', async () => {
    const { service, oauth } = setup(null);
    await expect(service.link(input, undefined)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(oauth.userId).not.toHaveBeenCalled();
  });
});
