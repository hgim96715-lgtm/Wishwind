import { translator, type TranslationContent } from './case-translation.content.js';

type Text = string | null;

interface ListLike {
  title: string;
  summary: string;
  location: Text;
}

/** 사건 목록 한 줄(제목·요약·장소) */
export function overlayListItem<T extends ListLike>(item: T, content: TranslationContent | undefined): T {
  if (!content) return item;
  const tr = translator(content);
  return { ...item, title: tr('case.title', item.title), summary: tr('case.summary', item.summary), location: tr('case.location', item.location) };
}

interface ChangeLike {
  id: string;
  name: string;
  description: string;
  sourceTitle: string;
}

export function overlayChange<T extends ChangeLike>(change: T, content: TranslationContent | undefined): T {
  if (!content) return change;
  const tr = translator(content);
  return {
    ...change,
    name: tr(`change.${change.id}.name`, change.name),
    description: tr(`change.${change.id}.description`, change.description),
    sourceTitle: tr(`change.${change.id}.sourceTitle`, change.sourceTitle),
  };
}

interface DetailLike extends ListLike {
  overview: Text;
  victimCountNote: Text;
  imageAlt: Text;
  overviewLinkLabel: Text;
  timeline: { id: string; title: string; description: Text }[];
  victims: { id: string; name: Text; alias: Text; description: Text }[];
  suspects: {
    id: string;
    name: Text;
    alias: Text;
    description: Text;
    charges: Text;
    identityDisclosureAgency: Text;
    photoSourceAgency: Text;
    sentences: { id: string; courtName: Text; penalty: Text; verdict: Text }[];
  }[];
  suspiciousCircumstances: { id: string; title: string; description: Text }[];
  unsolvedQuestions: { id: string; question: string; description: Text; answer: Text }[];
  changes: ChangeLike[];
  relatedContents: { id: string; note: Text }[];
}

/** 사건 상세 전체. 공개 규칙으로 가려진 칸(이름 등)은 원문 해시가 달라 그대로 남음 */
export function overlayDetail<T extends DetailLike>(d: T, content: TranslationContent | undefined): T & { translated: boolean } {
  if (!content) return { ...d, translated: false };
  const tr = translator(content);
  return {
    ...overlayListItem(d, content),
    translated: true,
    overview: tr('case.overview', d.overview),
    victimCountNote: tr('case.victimCountNote', d.victimCountNote),
    imageAlt: tr('case.imageAlt', d.imageAlt),
    overviewLinkLabel: tr('case.overviewLinkLabel', d.overviewLinkLabel),
    timeline: d.timeline.map((t) => ({ ...t, title: tr(`timeline.${t.id}.title`, t.title), description: tr(`timeline.${t.id}.description`, t.description) })),
    victims: d.victims.map((v) => ({
      ...v,
      name: tr(`victim.${v.id}.name`, v.name),
      alias: tr(`victim.${v.id}.alias`, v.alias),
      description: tr(`victim.${v.id}.description`, v.description),
    })),
    suspects: d.suspects.map((s) => ({
      ...s,
      name: tr(`suspect.${s.id}.name`, s.name),
      alias: tr(`suspect.${s.id}.alias`, s.alias),
      description: tr(`suspect.${s.id}.description`, s.description),
      charges: tr(`suspect.${s.id}.charges`, s.charges),
      identityDisclosureAgency: tr(`suspect.${s.id}.identityDisclosureAgency`, s.identityDisclosureAgency),
      photoSourceAgency: tr(`suspect.${s.id}.photoSourceAgency`, s.photoSourceAgency),
      sentences: s.sentences.map((x) => ({
        ...x,
        courtName: tr(`sentence.${x.id}.courtName`, x.courtName),
        penalty: tr(`sentence.${x.id}.penalty`, x.penalty),
        verdict: tr(`sentence.${x.id}.verdict`, x.verdict),
      })),
    })),
    suspiciousCircumstances: d.suspiciousCircumstances.map((c) => ({
      ...c,
      title: tr(`circumstance.${c.id}.title`, c.title),
      description: tr(`circumstance.${c.id}.description`, c.description),
    })),
    unsolvedQuestions: d.unsolvedQuestions.map((q) => ({
      ...q,
      question: tr(`question.${q.id}.question`, q.question),
      description: tr(`question.${q.id}.description`, q.description),
      answer: tr(`question.${q.id}.answer`, q.answer),
    })),
    changes: d.changes.map((c) => overlayChange(c, content)),
    relatedContents: d.relatedContents.map((r) => ({ ...r, note: tr(`related.${r.id}.note`, r.note) })),
  };
}

interface StoryLike {
  title: string;
  summary: string;
  body: string;
  sourceTitle: string;
  slides: { alt: string }[];
}

/** 카드뉴스 공개 응답에 번역을 덧씌움 */
export function overlayStory<T extends StoryLike>(story: T, content: TranslationContent | undefined): T & { translated: boolean } {
  if (!content) return { ...story, translated: false };
  const tr = translator(content);
  return {
    ...story,
    translated: true,
    title: tr('story.title', story.title),
    summary: tr('story.summary', story.summary),
    body: tr('story.body', story.body),
    sourceTitle: tr('story.sourceTitle', story.sourceTitle),
    slides: story.slides.map((s, i) => ({ ...s, alt: tr(`slide.${i}.alt`, s.alt) })),
  };
}
