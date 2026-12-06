import { describe, expect, it } from 'vitest';
import { hashText, mergeContent, sourceEntries, staleKeys, translator, type TranslatableCase } from './case-translation.content.js';
import { overlayDetail } from './case-translation.overlay.js';

const base: TranslatableCase = {
  title: '신림역 흉기 난동 사건',
  summary: '행인을 공격한 사건',
  overview: null,
  location: 'Seoul',
  victimCountNote: null,
  imageAlt: null,
  overviewLinkLabel: null,
  timeline: [{ id: 't1', title: '체포', description: null }],
  victims: [],
  suspects: [{ id: 's1', name: '조선', alias: null, description: null, charges: '살인', identityDisclosureAgency: null, photoSourceAgency: null, sentences: [{ id: 'x1', courtName: null, penalty: '무기징역', verdict: null }] }],
  suspiciousCircumstances: [],
  unsolvedQuestions: [],
  changes: [],
  relatedContents: [],
};

describe('사건 번역 칸', () => {
  it('한글이 있는 칸만 모음', () => {
    const keys = [...sourceEntries(base).keys()];
    expect(keys).toContain('case.title');
    expect(keys).toContain('sentence.x1.penalty');
    expect(keys).not.toContain('case.location');
  });

  it('원문이 바뀐 칸만 다시 옮길 대상으로 잡음', () => {
    const source = sourceEntries(base);
    const content = mergeContent(source, null, new Map([...source.keys()].map((k) => [k, `EN ${k}`])));
    expect(staleKeys(source, content)).toEqual([]);
    const edited = sourceEntries({ ...base, summary: '행인 4명을 공격한 사건' });
    expect(staleKeys(edited, content)).toEqual(['case.summary']);
  });

  it('원문 해시가 같을 때만 덧씌움 (가려진 이름은 그대로)', () => {
    const content = { 'case.title': { h: hashText('신림역 흉기 난동 사건'), t: 'Sillim Station stabbing' }, 'suspect.s1.name': { h: hashText('조선'), t: 'Cho Seon' } };
    const tr = translator(content);
    expect(tr('case.title', '신림역 흉기 난동 사건')).toBe('Sillim Station stabbing');
    expect(tr('case.title', '고친 제목')).toBe('고친 제목');
    expect(tr('suspect.s1.name', null)).toBeNull();
  });

  it('상세 화면에 덧씌우고 번역 표시를 붙임', () => {
    const content = { 'sentence.x1.penalty': { h: hashText('무기징역'), t: 'Life imprisonment' } };
    const out = overlayDetail({ ...base, location: null }, content);
    expect(out.translated).toBe(true);
    expect(out.suspects[0].sentences[0].penalty).toBe('Life imprisonment');
    expect(out.title).toBe(base.title);
  });
});
