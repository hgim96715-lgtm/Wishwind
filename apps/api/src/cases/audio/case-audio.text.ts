import { createHash } from 'node:crypto';

type Precision = 'DAY' | 'MONTH' | 'YEAR' | 'UNKNOWN';
export interface ListenSource {
  title: string;
  summary?: string | null;
  overview?: string | null;
  timeline?: { occurredAt: Date | string | null; occurredAtPrecision: Precision; title: string; description?: string | null }[];
}

function koDate(value: Date | string | null, precision: Precision) {
  if (!value || precision === 'UNKNOWN') return null;
  const d = new Date(value);
  const [y, m, day] = [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()];
  if (precision === 'YEAR') return `${y}년`;
  if (precision === 'MONTH') return `${y}년 ${m}월`;
  return `${y}년 ${m}월 ${day}일`;
}

/** 소리로 읽을 글: 제목 → 요약 → 개요 → 사건 흐름. 출처 괄호([1] 등)와 링크는 빼고 읽음 */
export function listenText(c: ListenSource) {
  const timeline = (c.timeline ?? []).map((e) => [koDate(e.occurredAt, e.occurredAtPrecision), e.title, e.description].filter(Boolean).join('. '));
  return [c.title, c.summary, c.overview, timeline.length ? '사건 흐름입니다.' : null, ...timeline]
    .filter((v): v is string => !!v && !!v.trim())
    .join('\n\n')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export const listenHash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16);

/** Google TTS 한 번 요청은 5,000바이트까지라 문장 경계에서 4,000바이트 안쪽으로 나눔 */
export function chunkByBytes(text: string, limit = 4000) {
  const sentences = text.split(/(?<=[.!?。]|[다요음함]\.)\s+|\n+/).map((s) => s.trim()).filter(Boolean);
  const out: string[] = [];
  let cur = '';
  for (const s of sentences) {
    const next = cur ? `${cur} ${s}` : s;
    if (Buffer.byteLength(next) <= limit) { cur = next; continue; }
    if (cur) out.push(cur);
    // 한 문장이 너무 길면 글자 단위로 자름
    let rest = s;
    while (Buffer.byteLength(rest) > limit) {
      let cut = Math.floor(limit / 3);
      while (Buffer.byteLength(rest.slice(0, cut)) > limit) cut--;
      out.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    cur = rest;
  }
  if (cur) out.push(cur);
  return out;
}
