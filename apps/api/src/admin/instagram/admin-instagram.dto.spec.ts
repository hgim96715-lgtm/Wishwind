import { describe, expect, it } from 'vitest';
import { instagramPostSchema } from './admin-instagram.dto.js';

const post = { postedOn: '2026-11-29', kind: 'REEL', title: '사건 기록' };
const webp = `data:image/webp;base64,${Buffer.from('RIFF0000WEBP0123').toString('base64')}`;

describe('인스타 기록 이미지 검증', () => {
  it('이미지를 변경하지 않는 수정과 이미지 삭제를 구분한다', () => {
    expect(instagramPostSchema.parse(post).thumbnailData).toBeUndefined();
    expect(instagramPostSchema.parse({ ...post, thumbnailData: null }).thumbnailData).toBeNull();
  });
  it('WebP 이미지 데이터만 허용하고 잘못된 값은 거절한다', () => {
    expect(instagramPostSchema.parse({ ...post, thumbnailData: webp }).thumbnailData).toBe(webp);
    expect(instagramPostSchema.safeParse({ ...post, thumbnailData: 'data:image/webp;base64,SGVsbG8=' }).success).toBe(false);
    expect(instagramPostSchema.safeParse({ ...post, thumbnailData: 'data:image/svg+xml;base64,SGVsbG8=' }).success).toBe(false);
    expect(instagramPostSchema.safeParse({ ...post, thumbnailData: `data:image/webp;base64,${'A'.repeat(350_000)}` }).success).toBe(false);
  });
});
