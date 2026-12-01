import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import { appleClientSecret, verifyAppleToken } from './apple-oauth.js';
import type { Env } from '../config/env.js';
import type { ProviderName } from './dto/account.dto.js';
import { googleTokenSchema, googleUserInfoSchema, naverProfileSchema, naverTokenSchema } from './schemas/oauth.schema.js';

const TIMEOUT_MS = 8000;
const LOGIN_FAILED = '로그인하지 못했습니다. 다시 시도해 주세요.';

/**
 * 네이버·구글 OAuth 2.0 (Authorization Code). client secret은 API 서버에만 있음.
 * 이메일·이름 같은 프로필은 요청하지 않고, 계정을 구분하는 고유 ID만 받음
 */
@Injectable()
export class OAuthClient {
  private readonly logger = new Logger(OAuthClient.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  available(): Record<ProviderName, boolean> {
    return { naver: !!this.credentials('naver'), google: !!this.credentials('google'), apple: !!this.appleCredentials() };
  }

  authorizeUrl(provider: ProviderName, redirectUri: string, state: string) {
    if (provider === 'apple') {
      const apple = this.appleCredentials();
      if (!apple) throw new ServiceUnavailableException('Apple 로그인이 아직 설정되지 않았습니다.');
      const q = new URLSearchParams({ response_type: 'code', response_mode: 'query', client_id: apple.id, redirect_uri: redirectUri, state });
      return `https://appleid.apple.com/auth/authorize?${q}`;
    }
    const { id } = this.require(provider);
    if (provider === 'naver') {
      const q = new URLSearchParams({ response_type: 'code', client_id: id, redirect_uri: redirectUri, state });
      return `https://nid.naver.com/oauth2.0/authorize?${q}`;
    }
    const q = new URLSearchParams({
      response_type: 'code',
      client_id: id,
      redirect_uri: redirectUri,
      scope: 'openid',
      state,
      prompt: 'select_account',
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
  }

  /** code → 공급자 계정 고유 ID */
  async userId(provider: ProviderName, code: string, state: string, redirectUri: string): Promise<string> {
    if (provider === 'apple') {
      const apple = this.appleCredentials();
      if (!apple) throw new ServiceUnavailableException('Apple 로그인이 아직 설정되지 않았습니다.');
      const secret = appleClientSecret(apple.id, apple.teamId, apple.keyId, apple.privateKey);
      const token = await this.json('https://appleid.apple.com/auth/token', {
        method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'authorization_code', client_id: apple.id, client_secret: secret, code, redirect_uri: redirectUri }),
      }, z.object({ id_token: z.string().min(1) }), 'apple_token');
      const keys = await this.json('https://appleid.apple.com/auth/keys', {}, z.object({ keys: z.array(z.record(z.string(), z.unknown())) }), 'apple_keys');
      try {
        return verifyAppleToken(token.id_token, apple.id, keys);
      } catch {
        this.logger.warn('Apple 로그인 실패: identity_token_verification');
        throw new BadRequestException(LOGIN_FAILED);
      }
    }
    const { id, secret } = this.require(provider);
    if (provider === 'naver') {
      const q = new URLSearchParams({ grant_type: 'authorization_code', client_id: id, client_secret: secret, code, state });
      const token = await this.json(`https://nid.naver.com/oauth2.0/token?${q}`, { method: 'POST' }, naverTokenSchema);
      if (!token.access_token) throw new BadRequestException(LOGIN_FAILED);
      const me = await this.json(
        'https://openapi.naver.com/v1/nid/me',
        { headers: { authorization: `Bearer ${token.access_token}` } },
        naverProfileSchema,
      );
      if (me.resultcode !== '00' || !me.response) throw new BadRequestException(LOGIN_FAILED);
      return me.response.id;
    }
    const token = await this.json(
      'https://oauth2.googleapis.com/token',
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'authorization_code', client_id: id, client_secret: secret, code, redirect_uri: redirectUri }),
      },
      googleTokenSchema,
    );
    const me = await this.json(
      'https://openidconnect.googleapis.com/v1/userinfo',
      { headers: { authorization: `Bearer ${token.access_token}` } },
      googleUserInfoSchema,
    );
    return me.sub;
  }

  private appleCredentials() {
    const id = this.config.get('APPLE_CLIENT_ID', { infer: true });
    const teamId = this.config.get('APPLE_TEAM_ID', { infer: true });
    const keyId = this.config.get('APPLE_KEY_ID', { infer: true });
    const privateKey = this.config.get('APPLE_PRIVATE_KEY', { infer: true });
    return id && teamId && keyId && privateKey ? { id, teamId, keyId, privateKey } : null;
  }

  private credentials(provider: Exclude<ProviderName, 'apple'>) {
    const id = this.config.get(provider === 'naver' ? 'NAVER_CLIENT_ID' : 'GOOGLE_CLIENT_ID', { infer: true });
    const secret = this.config.get(provider === 'naver' ? 'NAVER_CLIENT_SECRET' : 'GOOGLE_CLIENT_SECRET', { infer: true });
    return id && secret ? { id, secret } : null;
  }

  private require(provider: Exclude<ProviderName, 'apple'>) {
    const c = this.credentials(provider);
    if (!c) throw new ServiceUnavailableException(`${provider === 'naver' ? '네이버' : '구글'} 로그인이 아직 설정되지 않았습니다.`);
    return c;
  }

  /** 외부 응답은 zod로 검사. 실패 내용(토큰 등)은 로그·응답에 남기지 않음 */
  private async json<T extends z.ZodType>(url: string, init: RequestInit, schema: T, stage?: 'apple_token' | 'apple_keys'): Promise<z.output<T>> {
    let res: Response;
    try {
      res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch {
      if (stage) this.logger.warn(`Apple 로그인 실패: ${stage} 네트워크 오류`);
      throw new ServiceUnavailableException('로그인 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    }
    const body: unknown = await res.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!res.ok || !parsed.success) {
      if (stage) {
        const error = z.object({ error: z.enum(['invalid_client', 'invalid_grant', 'invalid_request', 'unauthorized_client', 'unsupported_grant_type']) }).safeParse(body);
        this.logger.warn(`Apple 로그인 실패: ${stage}, HTTP ${res.status}, ${error.success ? error.data.error : 'unexpected_response'}`);
      }
      throw new BadRequestException(LOGIN_FAILED);
    }
    return parsed.data;
  }
}
