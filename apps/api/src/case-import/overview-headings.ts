export type OverviewHeading = { at: string; title: string };

/** 개요 문장 앞에 '## 소제목'을 끼워 넣음. at은 그 문장의 첫머리(개요 안에서 한 번만 나와야 함) */
export function applyOverviewHeadings(overview: string, headings: OverviewHeading[]): string {
  if (/^## /m.test(overview)) throw new Error('이미 소제목이 있는 개요입니다');
  const spots = headings.map((h) => {
    const first = overview.indexOf(h.at);
    if (first < 0) throw new Error(`개요에서 찾을 수 없음: ${h.at}`);
    if (overview.indexOf(h.at, first + 1) >= 0) throw new Error(`개요에 여러 번 나옴: ${h.at}`);
    const before = overview.slice(0, first);
    if (before.length > 0 && !/\s$/.test(before)) throw new Error(`문장 첫머리가 아님: ${h.at}`);
    return { index: first, title: h.title };
  });
  spots.sort((a, b) => b.index - a.index);
  let result = overview;
  for (const { index, title } of spots) {
    const head = result.slice(0, index).replace(/\s+$/, '');
    const tail = result.slice(index);
    result = head ? `${head}\n\n## ${title}\n${tail}` : `## ${title}\n${tail}`;
  }
  return result;
}
