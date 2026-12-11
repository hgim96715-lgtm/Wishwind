import { applyOverviewHeadings } from './overview-headings.js';

describe('applyOverviewHeadings', () => {
  const text = '첫 문장입니다. 둘째 문장입니다.\n\n셋째 문장입니다.';

  it('문단 앞과 문단 중간에 소제목을 끼운다', () => {
    expect(
      applyOverviewHeadings(text, [
        { at: '첫 문장', title: '시작' },
        { at: '둘째 문장', title: '이어서' },
        { at: '셋째 문장', title: '끝' },
      ]),
    ).toBe('## 시작\n첫 문장입니다.\n\n## 이어서\n둘째 문장입니다.\n\n## 끝\n셋째 문장입니다.');
  });

  it('찾을 수 없거나 여러 번 나오면 거부한다', () => {
    expect(() => applyOverviewHeadings(text, [{ at: '없는', title: 'x' }])).toThrow();
    expect(() => applyOverviewHeadings(text, [{ at: '문장입니다', title: 'x' }])).toThrow();
  });

  it('이미 소제목이 있으면 거부한다', () => {
    expect(() => applyOverviewHeadings('## 제목\n본문입니다.', [{ at: '본문', title: 'x' }])).toThrow();
  });
});
