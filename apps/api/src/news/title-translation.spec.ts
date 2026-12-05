import { describe, expect, it } from 'vitest';
import { isBrokenKoreanTitle } from './title-translation.js';

describe('isBrokenKoreanTitle', () => {
  it('한자·가나가 남은 번역을 깨진 것으로 본다', () => {
    expect(isBrokenKoreanTitle('자매 얼굴 등을 때려 骨折 의심... 살인미수 혐의 무직 남성 체포')).toBe(true);
    expect(isBrokenKoreanTitle('용의자 ニュース 보도')).toBe(true);
  });
  it('한글에 영어 단어가 붙어 남은 번역을 깨진 것으로 본다', () => {
    expect(isBrokenKoreanTitle('트락especially 강 방수로에서 떠내려가 실종된 남학생 수색 계속')).toBe(true);
  });
  it('정상 번역과 널리 쓰는 약어는 통과시킨다', () => {
    expect(isBrokenKoreanTitle('자매 얼굴을 때려 뼈가 부러진 혐의 무직 남성 체포 (시즈오카)')).toBe(false);
    expect(isBrokenKoreanTitle('FBI, 미제 사건 DNA 재분석 착수')).toBe(false);
    expect(isBrokenKoreanTitle('CCTV 속 실종자 마지막 모습 공개')).toBe(false);
  });
});
