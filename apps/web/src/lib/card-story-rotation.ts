const DAY_MS = 24 * 60 * 60 * 1000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 공개일을 포함한 3일은 최신 글을 우선하고, 이후 한국 날짜별로 순환함. */
export function selectDailyCardStory<T extends { id: string; publishedAt: string | null }>(stories: readonly T[], now: number): T | undefined {
  if (stories.length === 0) return undefined;
  const ordered = [...stories].sort((a, b) => {
    const aTime = Date.parse(a.publishedAt ?? "") || 0;
    const bTime = Date.parse(b.publishedAt ?? "") || 0;
    return bTime - aTime || a.id.localeCompare(b.id);
  });
  const day = Math.floor((now + KST_OFFSET_MS) / DAY_MS);
  const latestAt = Date.parse(ordered[0].publishedAt ?? "");
  if (Number.isFinite(latestAt)) {
    const publishedDay = Math.floor((latestAt + KST_OFFSET_MS) / DAY_MS);
    if (day >= publishedDay && day - publishedDay < 3) return ordered[0];
  }
  return ordered[((day % ordered.length) + ordered.length) % ordered.length];
}
