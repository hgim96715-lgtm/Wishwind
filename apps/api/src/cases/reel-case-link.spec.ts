import { describe, expect, it } from 'vitest';
import { caseSlugsInCaption } from './reel-case-link.js';

describe('caseSlugsInCaption', () => {
  it('주소에 적힌 사건 슬러그를 찾는다', () => {
    expect(caseSlugsInCaption('기록은 여기에 https://wishwind.org/cases/ten-boom-family-betrayal-arrest')).toEqual(['ten-boom-family-betrayal-arrest']);
  });

  it('영문 주소와 file 파라미터도 읽는다', () => {
    expect(caseSlugsInCaption('https://wishwind.org/en/cases/lee-hyeongho-kidnapping')).toEqual(['lee-hyeongho-kidnapping']);
    expect(caseSlugsInCaption('https://wishwind.org/cases?file=golden-state-killer')).toEqual(['golden-state-killer']);
  });

  it('없으면 빈 목록', () => {
    expect(caseSlugsInCaption('오늘의 기록 #위시윈드')).toEqual([]);
    expect(caseSlugsInCaption(undefined)).toEqual([]);
  });
});
