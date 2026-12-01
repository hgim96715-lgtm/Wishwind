import { generateKeyPairSync, sign, verify } from 'node:crypto';
import { appleClientSecret, verifyAppleToken } from './apple-oauth.js';

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

describe('Apple 로그인 토큰', () => {
  it('Apple 서명과 발급자·대상·만료가 맞는 토큰만 수락함', () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'key', use: 'sig' };
    const header = encode({ alg: 'RS256', kid: 'key' });
    const token = (claims: Record<string, unknown>) => {
      const data = `${header}.${encode(claims)}`;
      return `${data}.${sign('RSA-SHA256', Buffer.from(data), privateKey).toString('base64url')}`;
    };
    const claims = { iss: 'https://appleid.apple.com', aud: 'web-id', exp: 2000, iat: 900, sub: 'apple-user' };
    expect(verifyAppleToken(token(claims), 'web-id', { keys: [jwk] }, 1000)).toBe('apple-user');
    expect(() => verifyAppleToken(token({ ...claims, aud: 'other' }), 'web-id', { keys: [jwk] }, 1000)).toThrow();
    expect(() => verifyAppleToken(token({ ...claims, exp: 1000 }), 'web-id', { keys: [jwk] }, 1000)).toThrow();
    expect(() => verifyAppleToken(token(claims), 'web-id', { keys: [{ ...jwk, kid: 'other' }] }, 1000)).toThrow();
    expect(() => verifyAppleToken(`${token(claims)}x`, 'web-id', { keys: [jwk] }, 1000)).toThrow();
  });

  it('클라이언트 비밀값을 ES256 서명으로 생성함', () => {
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const pem = privateKey.export({ format: 'pem', type: 'pkcs8' }).toString();
    const jwt = appleClientSecret('web-id', 'team', 'key', pem, 1000);
    expect(() => appleClientSecret('web-id', 'team', 'key', `"${pem.replace(/\n/g, '\\n')}"`, 1000)).not.toThrow();
    expect(() => appleClientSecret('web-id', 'team', 'key', '잘못된 키', 1000)).toThrow('APPLE_PRIVATE_KEY');
    const [header, body, signature] = jwt.split('.');
    expect(JSON.parse(Buffer.from(body, 'base64url').toString())).toMatchObject({ iss: 'team', sub: 'web-id', aud: 'https://appleid.apple.com', exp: 1300 });
    expect(verify('sha256', Buffer.from(`${header}.${body}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url'))).toBe(true);
  });
});
