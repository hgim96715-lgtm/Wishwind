import { createHash } from 'node:crypto';

export const TRANSLATION_LOCALES = ['en'] as const;
export type TranslationLocale = (typeof TRANSLATION_LOCALES)[number];

/** 쿼리스트링 locale → 번역이 있는 언어면 그 언어, 아니면 null(한국어 원문) */
export function translationLocale(value: unknown): TranslationLocale | null {
  return value === 'en' ? 'en' : null;
}

/** 칸 이름 → { h: 원문 해시, t: 번역 } */
export type TranslationContent = Record<string, { h: string; t: string }>;

export function hashText(text: string) {
  return createHash('sha256').update(text).digest('base64url').slice(0, 16);
}

const HANGUL = /[가-힣]/;

/** 번역할 원문을 칸 이름과 함께 모음. 한글이 없는 칸(이미 영어인 이름 등)은 옮기지 않음 */
export interface TranslatableCase {
  title: string;
  summary: string;
  overview: string | null;
  location: string | null;
  victimCountNote: string | null;
  imageAlt: string | null;
  overviewLinkLabel: string | null;
  timeline: { id: string; title: string; description: string | null }[];
  victims: { id: string; name: string | null; alias: string | null; description: string | null }[];
  suspects: {
    id: string;
    name: string | null;
    alias: string | null;
    description: string | null;
    charges: string | null;
    identityDisclosureAgency: string | null;
    photoSourceAgency: string | null;
    sentences: { id: string; courtName: string | null; penalty: string | null; verdict: string | null }[];
  }[];
  suspiciousCircumstances: { id: string; title: string; description: string | null }[];
  unsolvedQuestions: { id: string; question: string; description: string | null; answer: string | null }[];
  changes: { id: string; name: string; description: string; sourceTitle: string }[];
  relatedContents: { id: string; note: string | null }[];
}

export function sourceEntries(c: TranslatableCase): Map<string, string> {
  const out = new Map<string, string>();
  const put = (key: string, value: string | null | undefined) => {
    const text = value?.trim();
    if (text && HANGUL.test(text)) out.set(key, text);
  };
  put('case.title', c.title);
  put('case.summary', c.summary);
  put('case.overview', c.overview);
  put('case.location', c.location);
  put('case.victimCountNote', c.victimCountNote);
  put('case.imageAlt', c.imageAlt);
  put('case.overviewLinkLabel', c.overviewLinkLabel);
  for (const t of c.timeline) {
    put(`timeline.${t.id}.title`, t.title);
    put(`timeline.${t.id}.description`, t.description);
  }
  for (const v of c.victims) {
    put(`victim.${v.id}.name`, v.name);
    put(`victim.${v.id}.alias`, v.alias);
    put(`victim.${v.id}.description`, v.description);
  }
  for (const s of c.suspects) {
    put(`suspect.${s.id}.name`, s.name);
    put(`suspect.${s.id}.alias`, s.alias);
    put(`suspect.${s.id}.description`, s.description);
    put(`suspect.${s.id}.charges`, s.charges);
    put(`suspect.${s.id}.identityDisclosureAgency`, s.identityDisclosureAgency);
    put(`suspect.${s.id}.photoSourceAgency`, s.photoSourceAgency);
    for (const x of s.sentences) {
      put(`sentence.${x.id}.courtName`, x.courtName);
      put(`sentence.${x.id}.penalty`, x.penalty);
      put(`sentence.${x.id}.verdict`, x.verdict);
    }
  }
  for (const x of c.suspiciousCircumstances) {
    put(`circumstance.${x.id}.title`, x.title);
    put(`circumstance.${x.id}.description`, x.description);
  }
  for (const q of c.unsolvedQuestions) {
    put(`question.${q.id}.question`, q.question);
    put(`question.${q.id}.description`, q.description);
    put(`question.${q.id}.answer`, q.answer);
  }
  for (const ch of c.changes) {
    put(`change.${ch.id}.name`, ch.name);
    put(`change.${ch.id}.description`, ch.description);
    put(`change.${ch.id}.sourceTitle`, ch.sourceTitle);
  }
  for (const r of c.relatedContents) put(`related.${r.id}.note`, r.note);
  return out;
}

/** 번역이 없거나 원문이 바뀐 칸 */
export function staleKeys(source: Map<string, string>, content: TranslationContent | null | undefined) {
  const keys: string[] = [];
  for (const [key, text] of source) {
    if (content?.[key]?.h !== hashText(text)) keys.push(key);
  }
  return keys;
}

/** 새로 옮긴 칸을 합치고, 원문에서 사라진 칸은 지움 */
export function mergeContent(
  source: Map<string, string>,
  previous: TranslationContent | null | undefined,
  translated: Map<string, string>,
): TranslationContent {
  const next: TranslationContent = {};
  for (const [key, text] of source) {
    const h = hashText(text);
    const fresh = translated.get(key);
    if (fresh) next[key] = { h, t: fresh };
    else if (previous?.[key]?.h === h) next[key] = previous[key];
  }
  return next;
}

/**
 * 화면에 나갈 값 하나를 번역으로 바꿈. 지금 값의 해시가 번역할 때의 원문 해시와 같을 때만 바꿈
 * → 원문을 고친 뒤 아직 다시 옮기지 않은 칸, 공개 규칙 때문에 가려진 이름 등은 그대로 둠
 */
export function translator(content: TranslationContent | null | undefined) {
  return <T extends string | null | undefined>(key: string, value: T): T => {
    if (!content || !value) return value;
    const entry = content[key];
    return (entry && entry.h === hashText(value.trim()) ? entry.t : value) as T;
  };
}

/** 카드뉴스 글에서 옮길 칸. 카드 이미지 속 글자는 옮기지 못하므로 그림 설명(alt)을 옮김 */
export interface TranslatableStory {
  title: string;
  summary: string;
  body: string;
  sourceTitle: string;
  alts: string[];
}

export function storySourceEntries(s: TranslatableStory): Map<string, string> {
  const out = new Map<string, string>();
  const put = (key: string, value: string | null | undefined) => {
    const text = value?.trim();
    if (text && HANGUL.test(text)) out.set(key, text);
  };
  put('story.title', s.title);
  put('story.summary', s.summary);
  put('story.body', s.body);
  put('story.sourceTitle', s.sourceTitle);
  s.alts.forEach((alt, i) => put(`slide.${i}.alt`, alt));
  return out;
}
