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
  const folder = (i: number) => (
    <li key={i} className="sk-folder">
      <span className="sk-line" style={{ width: "40%" }} />
      <span className="sk-line sk-line--lg" style={{ width: "78%" }} />
      <span className="sk-line" style={{ width: "92%" }} />
      <span className="sk-line" style={{ width: "55%" }} />
    </li>
  );
  return (
    <div role="status" aria-label={label}>
      <div className="sk-stack">
        <span className="sk-line sk-line--lg" style={{ width: "12rem" }} />
        <span className="sk-line" style={{ width: "min(100%, 18rem)" }} />
        <div className="sk-row" style={{ marginTop: "0.6rem" }}><span className="sk" style={{ width: "min(100%, 15rem)", height: "2.8rem", borderRadius: "999px" }} /><span className="sk" style={{ width: "9rem", height: "2.8rem", borderRadius: "999px" }} /></div>
      </div>
      <ul className="pv2-cabinet" aria-hidden>{Array.from({ length: filtered ? 4 : 6 }, (_, i) => folder(i))}</ul>
    </div>
  );
}
