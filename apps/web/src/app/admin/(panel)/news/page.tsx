
import { LinkArrow } from "@/components/common/LinkArrow";
import type { Metadata } from "next";
import { Suspense } from "react";

import { ActionForm, Button } from "@/components/admin/ActionForm";
import { Empty, ErrorBox, FilterTabs, PageTitle, Skeleton, inputClass } from "@/components/admin/ui";
import { createCaseFromNews, dismissAllNews, setNewsStatus, syncNews, translateNews } from "@/app/admin/actions";
import { CATEGORY_LABEL } from "@/lib/cases/labels";
import type { CaseCategory } from "@/lib/cases/types";
import { formatDateTime } from "@/lib/admin/labels";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { AdminCaseList, NewsItem, NewsStatus } from "@/lib/admin/types";

export const metadata: Metadata = { title: "새 뉴스 확인" };

const TABS: { key: NewsStatus; label: string }[] = [
  { key: "NEW", label: "확인 전" },
  { key: "PUBLISHED", label: "바람 브리핑에 공개" },
  { key: "DISMISSED", label: "숨김" },
];

export default function NewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <>
      <PageTitle
        title="새 뉴스 확인"
        description="수집된 사건·실종 기사를 검토하고 바람 브리핑에 공개합니다. 사건에 연결하거나 새 사건 초안을 만들 수 있습니다."
      />
      <div className="mb-5 flex flex-wrap items-start gap-3">
        <ActionForm action={syncNews}>
          <Button>지금 새로 가져오기</Button>
        </ActionForm>
        <ActionForm action={dismissAllNews} confirmMessage="확인 전인 기사를 모두 숨길까요?">
          <Button tone="danger">확인 전 기사 모두 숨기기</Button>
        </ActionForm>
      </div>
      <Suspense fallback={<Skeleton />}>
        {searchParams.then((sp) => {
          const status = (TABS.find((t) => t.key === sp.status)?.key ?? "NEW") as NewsStatus;
          const scope = sp.scope === "foreign" ? "foreign" : "kr";
          return (
            <>
              <FilterTabs
                current={scope}
                items={[
                  { key: "kr", label: "🇰🇷 국내", href: `/admin/news?scope=kr&status=${status}` },
                  { key: "foreign", label: "🌐 해외 (미국·영국·일본)", href: `/admin/news?scope=foreign&status=${status}` },
                ]}
              />
              <Suspense key={`${scope}-${status}`} fallback={<Skeleton />}>
                <NewsList status={status} scope={scope} />
              </Suspense>
            </>
          );
        })}
      </Suspense>
    </>
  );
}

const FLAG: Record<NewsItem["region"], string> = { KR: "🇰🇷", US: "🇺🇸", GB: "🇬🇧", JP: "🇯🇵", CN: "🇨🇳", OTHER: "🌐" };

/** 관리자가 손대지 않은(reviewedAt 없음) 자동 분류 결과만 표시 */
const AUTO_LABEL: Record<NonNullable<NewsItem["autoVerdict"]>, { text: string; className: string }> = {
  PUBLISH: { text: "자동 공개", className: "bg-[#e3efe9] text-[#3d6b5a]" },
  DISMISS: { text: "자동 숨김", className: "bg-line text-muted" },
  HOLD: { text: "확인 필요", className: "bg-[#f5ead4] text-[#8a6420]" },
};

type NewsListResponse = { items: NewsItem[]; counts: Partial<Record<NewsStatus, number>>; papago: boolean; followups: NewsItem[] };

async function NewsList({ status, scope }: { status: NewsStatus; scope: "kr" | "foreign" }) {
  let data: NewsListResponse;
  let cases: AdminCaseList;
  try {
    [data, cases] = await Promise.all([
      adminGet<NewsListResponse>(`/news?status=${status}&scope=${scope}`),
      adminGet<AdminCaseList>("/cases"),
    ]);
  } catch (error) {
    if (error instanceof AdminApiError) return <ErrorBox message={error.message} />;
    throw error;
  }
  return (
    <>
      <FilterTabs
        current={status}
        items={TABS.map((t) => ({ ...t, href: `/admin/news?scope=${scope}&status=${t.key}`, count: data.counts[t.key] ?? 0 }))}
      />
      <section className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4" aria-label="사건 후속 기사 검토">
        <h2 className="font-semibold">수사·재판 중 또는 미제 사건 · 후속 기사 검토 {data.followups.length}건</h2>
        <p className="mt-1 text-xs leading-5 text-muted">최근 확인하지 않은 기사 500건 안에서 제목이 비슷한 후보입니다. 다른 사건일 수 있으므로 원문과 사건을 확인한 뒤 연결해 주세요. 상태는 자동으로 바뀌지 않습니다.</p>
        {data.followups.length === 0 ? <p className="mt-3 text-sm text-muted">현재 표시할 후보가 없습니다.</p> : (
          <ul className="mt-3 space-y-3">
            {data.followups.map((item) => (
              <li key={item.id} className="rounded-lg border border-line bg-surface p-3">
                <p className="text-xs font-medium text-amber-700 dark:text-amber-300">후속 기사 가능성 · 검토 필요</p>
                <a href={item.url} target="_blank" rel="noreferrer noopener" className="mt-1 block font-semibold hover:underline">{item.titleKo ?? item.title} <LinkArrow direction="external" /></a>
                <p className="mt-1 text-xs text-muted">{item.publisher} · {formatDateTime(item.publishedAt)} · 후보: {item.suggestions.map((c) => c.title).join(", ")}</p>
                <ActionForm action={setNewsStatus.bind(null, item.id, item.status === "PUBLISHED" ? "PUBLISHED" : "NEW")} className="mt-3 flex flex-wrap items-center gap-2">
                  <CaseSelect item={item} cases={cases} required />
                  <input name="timelineTitle" maxLength={200} placeholder="타임라인 제목 (선택)" className={`${inputClass} w-64 py-1.5`} />
                  <Button tone="ok">확인 후 사건에 연결</Button>
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
      </section>
      {scope === "foreign" && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <p className="text-xs text-subtle">
            {data.papago
              ? "새 기사를 모을 때 제목을 Papago로 한국어 번역해 둡니다. 번역이 어색하면 한국어 제목 칸을 고쳐서 공개하세요."
              : "Papago 키(PAPAGO_CLIENT_ID·SECRET)가 없어 제목을 번역하지 못합니다. apps/api/.env에 키를 넣고 API를 다시 시작하면 다음 수집부터 한국어 제목으로 보입니다."}
          </p>
          {data.papago && status === "NEW" && (
            <ActionForm inline action={translateNews}>
              <Button>번역 안 된 제목 번역하기</Button>
            </ActionForm>
          )}
        </div>
      )}
      {data.items.length === 0 ? (
        <Empty>{status === "NEW" ? "확인할 새 기사가 없습니다. 3시간마다 모아 사건 소식은 자동 공개하고, 확인이 필요한 기사만 여기에 남깁니다." : "기사가 없습니다."}</Empty>
      ) : (
        <ul className="space-y-2">
          {data.items.map((n) => (
            <li key={n.id} className="rounded-lg border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <span>{FLAG[n.region]}</span>
                <span className="font-medium text-foreground">{n.publisher}</span>
                <span>· {formatDateTime(n.publishedAt)}</span>
                <span className="text-subtle">· 검색어 “{n.query}”</span>
                {n.case && <span>· 연결: {n.case.title}</span>}
                {n.autoVerdict && !n.reviewedAt && (
                  <span className={`rounded px-1.5 py-0.5 font-medium ${AUTO_LABEL[n.autoVerdict].className}`}>
                    {AUTO_LABEL[n.autoVerdict].text}
                  </span>
                )}
              </div>
              <a href={n.url} target="_blank" rel="noreferrer noopener" className="mt-1 block font-medium transition-opacity hover:opacity-70">
                {n.titleKo ?? n.title} <LinkArrow direction="external" />
              </a>
              {n.titleKo && <p className="text-xs text-subtle">원문: {n.title}</p>}
              {n.autoReason && !n.reviewedAt && <p className="mt-1 text-xs text-subtle">Claude 판단: {n.autoReason}</p>}
              {n.suggestions.length > 0 && (
                <p className="mt-2 text-xs text-[#b0832f]">
                  이 사건 소식일 수 있습니다: {n.suggestions.map((c) => c.title).join(", ")}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {n.status !== "PUBLISHED" && (
                  <ActionForm inline action={setNewsStatus.bind(null, n.id, "PUBLISHED")} className="flex flex-wrap items-center gap-2">
                    {n.lang !== "ko" && (
                      <input
                        name="titleKo"
                        defaultValue={n.titleKo ?? ""}
                        maxLength={300}
                        placeholder="한국어 제목 (선택)"
                        className={`${inputClass} w-72 py-1.5`}
                      />
                    )}
                    <CaseSelect item={n} cases={cases} />
                    <input
                      name="timelineTitle"
                      maxLength={200}
                      placeholder="타임라인 제목 (비우면 기사 제목)"
                      className={`${inputClass} w-64 py-1.5`}
                    />
                    <Button tone="ok">바람 브리핑에 공개</Button>
                  </ActionForm>
                )}
                {n.status !== "DISMISSED" && (
                  <ActionForm inline action={setNewsStatus.bind(null, n.id, "DISMISSED")}>
                    <Button>숨기기</Button>
                  </ActionForm>
                )}
                {n.status !== "NEW" && (
                  <ActionForm inline action={setNewsStatus.bind(null, n.id, "NEW")}>
                    <Button>확인 전으로</Button>
                  </ActionForm>
                )}
              </div>
              {!n.caseId && <NewCaseForm item={n} />}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** 제목이 비슷한 사건을 맨 위에 두고 나머지 사건을 이어서 보여 줌. 초안 사건도 연결할 수 있음 */
function CaseSelect({ item, cases, required = false }: { item: NewsItem; cases: AdminCaseList; required?: boolean }) {
  const suggested = new Set(item.suggestions.map((c) => c.id));
  const rest = cases.items.filter((c) => !suggested.has(c.id));
  return (
    <select
      name="caseId"
      required={required}
      defaultValue={item.caseId ?? ""}
      className={`${inputClass} w-auto max-w-64 py-1.5`}
    >
      <option value="">{required ? "연결할 사건 선택" : "사건 연결 안 함"}</option>
      {item.suggestions.length > 0 && (
        <optgroup label="비슷한 사건">
          {item.suggestions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
              {c.isPublished ? "" : " (초안)"}
            </option>
          ))}
        </optgroup>
      )}
      <optgroup label="모든 사건">
        {rest.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
            {c.isPublished ? "" : " (초안)"}
          </option>
        ))}
      </optgroup>
    </select>
  );
}

const CATEGORIES = Object.entries(CATEGORY_LABEL) as [CaseCategory, string][];

/** 사건 기록실에 아직 없는 사건이면 이 기사로 '수사 중' 초안을 만듦 */
function NewCaseForm({ item }: { item: NewsItem }) {
  return (
    <details className="mt-3 rounded-md border border-dashed border-line p-3">
      <summary className="cursor-pointer text-sm font-medium text-muted">이 기사로 새 사건 만들기 (수사 중)</summary>
      <ActionForm action={createCaseFromNews.bind(null, item.id)} className="mt-3 space-y-2">
        <input
          name="title"
          required
          minLength={2}
          maxLength={200}
          placeholder="사건 이름 (예: 강남 학원 원장 초등생 성폭행 사건)"
          className={inputClass}
        />
        <textarea
          name="summary"
          required
          minLength={10}
          maxLength={500}
          rows={3}
          placeholder="한두 문장 요약. 확정 전이라 단정하지 말고 ‘~한 혐의로 수사 중입니다’처럼 써 주세요."
          className={inputClass}
        />
        <div className="flex flex-wrap gap-2">
          <select name="category" defaultValue="MURDER" className={`${inputClass} w-auto py-1.5`}>
            {CATEGORIES.map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
          <input name="location" maxLength={200} placeholder="지역 (선택)" className={`${inputClass} w-48 py-1.5`} />
          <input
            name="timelineTitle"
            maxLength={200}
            placeholder="첫 타임라인 제목 (비우면 기사 제목)"
            className={`${inputClass} w-64 py-1.5`}
          />
        </div>
        <p className="text-xs text-subtle">
          비공개 초안으로 만들어지고 이 기사가 첫 출처가 됩니다. 공개하려면 출처가 2곳 이상 필요하니, 후속 기사를 이 사건에 연결해 주세요.
        </p>
        <Button tone="ok">사건 초안 만들기</Button>
      </ActionForm>
    </details>
  );
}
