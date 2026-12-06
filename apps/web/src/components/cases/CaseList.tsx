import { ApiUnavailableError, InvalidQueryError, getCases, getFilePicks, getMediaCases } from "@/lib/cases/api";
import { hasActiveFilters, type CaseFilters } from "@/lib/cases/filters";
import { EvidenceWall } from "./EvidenceWall";
import { Notice } from "./Notice";
import { getT } from "@/i18n/server";

/** 개발 중에만 서버 실행 방법 같은 안내를 보여 줌 (배포 사이트에는 노출하지 않음) */
const IS_DEV = process.env.NODE_ENV === "development";

/** 요청마다 최신 목록을 가져오는 서버 컴포넌트. 페이지에서 Suspense로 감싸서 씀 */
export async function CaseList({ filters }: { filters: CaseFilters }) {
  const { t, locale } = await getT();
  const c$ = t.cases;
  let data;
  let pinned: string[] = [];
  let media: Awaited<ReturnType<typeof getMediaCases>> = [];
  try {
    data = await getCases(filters, locale);
    pinned = (await getFilePicks(locale).catch(() => [])).map((i) => i.slug);
    media = await getMediaCases(locale).catch(() => []);
  } catch (error) {
    if (error instanceof ApiUnavailableError) {
      return (
        <Notice title={c$.apiDown}>
          {IS_DEV ? (
            <>
              API 서버가 꺼져 있는 것 같습니다. <code>pnpm dev:api</code>로 서버를 켠 뒤 새로고침해 주세요.
            </>
          ) : (
            c$.retryLater
          )}
        </Notice>
      );
    }
    if (error instanceof InvalidQueryError) {
      return <Notice title={c$.badQuery}>{error.message}</Notice>;
    }
    throw error;
  }

  const filtered = hasActiveFilters(filters);

  if (data.items.length === 0) {
    return filtered ? (
      <Notice title={c$.noMatch}>
        {c$.noMatchBody}
      </Notice>
    ) : (
      <Notice title={c$.empty}>
        {IS_DEV ? (
          <>
            <code>pnpm db:seed</code>로 예시 사건을 넣어 볼 수 있습니다.
          </>
        ) : (
          c$.emptyBody
        )}
      </Notice>
    );
  }

  return (
    <EvidenceWall items={data.items} pinnedSlugs={pinned} mediaItems={filtered ? [] : media} filtered={filtered} />
  );
}

export function CaseListSkeleton({ filtered = false, label = "사건 목록을 불러오는 중" }: { filtered?: boolean; label?: string }) {
  const card = (i: number) => <div key={i} className="flex min-h-36 gap-4 rounded-2xl bg-surface p-4 sm:p-5"><div className="w-16 shrink-0 rounded-lg bg-line/60 sm:w-20" /><div className="flex flex-1 flex-col gap-3 py-1"><div className="h-3 w-24 max-w-full rounded bg-line/70" /><div className="h-5 w-3/4 rounded bg-line/70" /><div className="h-3 w-full rounded bg-line/50" /><div className="h-3 w-1/2 rounded bg-line/50" /></div></div>;
  return (
    <div role="status" aria-label={label} className="motion-safe:animate-pulse">
      {!filtered && <div className="mb-16"><div className="h-8 w-48 rounded bg-line/70" /><div className="mt-2 h-4 w-64 max-w-full rounded bg-line/50" /><div className="mt-6 grid gap-3 lg:grid-cols-3 lg:gap-4">{[0, 1, 2].map(card)}</div></div>}
      <div className="h-8 w-48 rounded bg-line/70" /><div className="mt-2 h-4 w-64 max-w-full rounded bg-line/50" />
      <div className="mt-5 flex flex-wrap gap-3"><div className="h-11 w-56 rounded-full bg-surface" /><div className="h-11 w-44 rounded-full bg-surface" /></div>
      <div className="mt-6 grid gap-3 md:grid-cols-2 md:gap-4">{[0, 1, 2, 3].map(card)}</div>
    </div>
  );
}
