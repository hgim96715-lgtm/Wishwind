import { describe, expect, it } from 'vitest';
import { relatedAddSchema } from './admin-cases.dto.js';

const base = { kind: 'TV_PROGRAM', title: '그것이 알고 싶다 1234회', platform: 'SBS', url: 'https://programs.sbs.co.kr/x' };

describe('관련 콘텐츠 입력 검사', () => {
  it('빈 칸은 null, 연도 문자열은 숫자로 바꿈', () => {
    const v = relatedAddSchema.parse({ ...base, creator: '', releaseYear: '2021', note: '' });
    expect(v).toMatchObject({ creator: null, releaseYear: 2021, note: null, language: 'ko', isDramatized: false });
    expect(relatedAddSchema.parse({ ...base, releaseYear: '' }).releaseYear).toBeNull();
  });

  it('위키 주소와 http 주소는 받지 않음', () => {
    expect(() => relatedAddSchema.parse({ ...base, url: 'https://ko.wikipedia.org/wiki/x' })).toThrow();
    expect(() => relatedAddSchema.parse({ ...base, url: 'https://namu.wiki/w/x' })).toThrow();
    expect(() => relatedAddSchema.parse({ ...base, url: 'http://example.com' })).toThrow();
  });

  it('인스타그램 릴스 주소를 검증함', () => {
    const reel = { ...base, kind: 'INSTAGRAM_REEL', platform: '인스타그램', creator: 'Wishwind' };
    expect(relatedAddSchema.safeParse({ ...reel, url: 'https://www.instagram.com/reel/ABC123/' }).success).toBe(true);
    expect(relatedAddSchema.safeParse({ ...reel, url: 'https://www.instagram.com/wishwind.official/reel/ABC123/' }).success).toBe(true);
    expect(relatedAddSchema.safeParse({ ...reel, url: 'https://instagram.com.evil.example/reel/ABC123/' }).success).toBe(false);
    expect(relatedAddSchema.safeParse({ ...reel, url: 'https://www.instagram.com/wishwind.official/' }).success).toBe(false);
  });

  it('각색 작품은 메모가 있어야 함', () => {
    expect(() => relatedAddSchema.parse({ ...base, kind: 'MOVIE', isDramatized: true })).toThrow();
    expect(relatedAddSchema.parse({ ...base, kind: 'MOVIE', isDramatized: true, note: '사건을 모티브로 한 극영화' }).isDramatized).toBe(true);
  });
});

describe('사건 이미지 입력 검사', () => {
  it('WebP 형식의 이미지와 출처를 받고 가짜 이미지와 위험한 주소는 거절함', async () => {
    const { caseEditSchema } = await import('./admin-cases.dto.js');
    const bytes = Buffer.from('RIFF0000WEBP', 'ascii');
    const imageData = `data:image/webp;base64,${bytes.toString('base64')}`;
    expect(caseEditSchema.safeParse({ imageData, imageAlt: '작품', imageSourceUrl: 'https://example.org', imageCredit: '작가 · 공개' }).success).toBe(true);
    expect(caseEditSchema.safeParse({ imageData: 'data:image/webp;base64,SGVsbG8=' }).success).toBe(false);
    expect(caseEditSchema.safeParse({ imageData: 'data:image/svg+xml;base64,SGVsbG8=' }).success).toBe(false);
    expect(caseEditSchema.safeParse({ imageSourceUrl: 'javascript:alert(1)' }).success).toBe(false);
  });
});
