import { createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';
import { BadRequestException } from '@nestjs/common';

const ISSUER = 'https://appleid.apple.com';
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

export function appleClientSecret(clientId: string, teamId: string, keyId: string, pem: string, now = Math.floor(Date.now() / 1000)): string {
  const header = encode({ alg: 'ES256', kid: keyId, typ: 'JWT' });
  const claims = encode({ iss: teamId, iat: now, exp: now + 300, aud: ISSUER, sub: clientId });
  const data = `${header}.${claims}`;
  const normalized = pem.trim().replace(/^([\"'])([\s\S]*)\1$/, '$2').replace(/\\r\\n/g, '\n').replace(/\\n/g, '\n');
  let key;
  try {
    key = createPrivateKey(normalized);
  } catch {
    throw new Error('Apple 로그인 개인 키 형식이 올바르지 않습니다. 서버의 APPLE_PRIVATE_KEY 설정을 확인해 주세요.');
  }
  const signature = sign('sha256', Buffer.from(data), { key, dsaEncoding: 'ieee-p1363' });
  return `${data}.${signature.toString('base64url')}`;
}

/** 토큰은 Apple 공개키의 서명·발급자·대상·만료를 모두 확인한 뒤에만 사용한다. */
export function verifyAppleToken(token: string, clientId: string, keys: unknown, now = Math.floor(Date.now() / 1000)): string {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error();
    const header: unknown = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
    const claims: unknown = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    if (!header || typeof header !== 'object' || !claims || typeof claims !== 'object' || !keys || typeof keys !== 'object') throw new Error();
    const h = header as Record<string, unknown>;
    const c = claims as Record<string, unknown>;
    const list = (keys as { keys?: unknown }).keys;
    if (h.alg !== 'RS256' || typeof h.kid !== 'string' || !Array.isArray(list)) throw new Error();
    const jwk = list.find((key: unknown) => key && typeof key === 'object' && (key as Record<string, unknown>).kid === h.kid && (key as Record<string, unknown>).kty === 'RSA' && (key as Record<string, unknown>).use === 'sig');
    if (!jwk || !verify('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(parts[2], 'base64url'))) throw new Error();
    if (c.iss !== ISSUER || c.aud !== clientId || typeof c.exp !== 'number' || c.exp <= now || typeof c.iat !== 'number' || c.iat > now + 60 || typeof c.sub !== 'string' || !c.sub) throw new Error();
    return c.sub;
  } catch {
    throw new BadRequestException('로그인하지 못했습니다. 다시 시도해 주세요.');
  }
}
