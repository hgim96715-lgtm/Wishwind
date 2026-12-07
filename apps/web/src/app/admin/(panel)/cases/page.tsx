import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm, Button } from "@/components/admin/ActionForm";
import { publishCase, runTranslations, runCaseAudio } from "@/app/admin/actions";
import { Badge, Empty, ErrorBox, FilterTabs, PageTitle, Skeleton, inputClass } from "@/components/admin/ui";
import { REVIEW_COLOR, REVIEW_LABEL, formatDateTime } from "@/lib/admin/labels";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { AdminCaseList, AdminCaseRow, ReviewStatus } from "@/lib/admin/types";
import { CATEGORY_LABEL, COUNTRY_LABEL, caseRoomCountry, caseStamp } from "@/lib/cases/labels";

export const metadata: Metadata = { title: "사건 검토·수정" };

const REVIEWS: ReviewStatus[] = ["NEEDS_REVIEW", "DRAFT", "VERIFIED", "REJECTED"];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default function AdminCasesPage({ searchParams }: PageProps<"/admin/cases">) {
  return (
    <>
      <PageTitle
        title="사건 검토·수정"
        description="검토 상태를 바꾸고 사건 내용을 고칩니다. 공개하려면 서로 다른 출처 2곳 이상이 필요합니다. 수사 중·재판 중 사건은 공개 설정과 관계없이 사건방에서 숨겨집니다."
      />
      <Suspense fallback={null}>
        <TranslationQueue />
          <AudioQueue />
      </Suspense>
      <Suspense fallback={<Skeleton />}>
        {searchParams.then((sp) => (
          <CaseTable q={one(sp.q)} review={one(sp.review)} published={one(sp.published)} status={one(sp.status)} />
        ))}
      </Suspense>
    </>
  );
}

/** 영어 번역이 남은 공개 사건 (영상 사건 먼저). API가 아직 배포 전이면 그리지 않음 */
async function TranslationQueue() {
  const data = await adminGet<{ configured: boolean; pending: { id: string; slug: string; title: string; stale: number }[] }>("/translations").catch(() => null);
  if (!data) return null;
  return (
    <section className="mb-5 rounded-lg border border-line bg-surface p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>
          <strong>영어 번역</strong>{" "}
          {!data.configured
            ? <span className="text-clay-ink">ANTHROPIC_API_KEY가 없어 번역이 꺼져 있습니다.</span>
            : data.pending.length === 0
              ? <span className="text-subtle">공개 사건이 모두 번역돼 있습니다.</span>
              : <span className="text-subtle">번역이 남은 공개 사건 {data.pending.length}건 · 15분마다 영상 사건부터 자동으로 옮깁니다</span>}
        </p>
        {data.configured && data.pending.length > 0 && (
          <ActionForm action={runTranslations} inline>
            <Button>지금 10건 번역</Button>
          </ActionForm>
        )}
      </div>
      {data.pending.length > 0 && (
        <p className="mt-2 line-clamp-2 text-xs text-subtle">다음 차례: {data.pending.slice(0, 6).map((p) => p.title).join(" · ")}</p>
      )}
    </section>
  );
}

/** 사건 소리로 듣기 음성(Google Chirp 3: HD) 만든 현황. 매달 100만 자까지 무료 */
async function AudioQueue() {
  const data = await adminGet<{ configured: boolean; total: number; made: number; chars: number }>("/case-audio").catch(() => null);
  if (!data) return null;
  return (
    <section className="mb-5 rounded-lg border border-line bg-surface p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>
          <strong>소리로 듣기</strong>{" "}
          {!data.configured
            ? <span className="text-clay-ink">GOOGLE_TTS_API_KEY 또는 R2 설정이 없어 음성을 만들지 않습니다.</span>
            : <span className="text-subtle">음성 {data.made}/{data.total}건 · 지금까지 {data.chars.toLocaleString("ko-KR")}자 · 30분마다 영상 사건부터 자동으로 만듭니다</span>}
        </p>
        {data.configured && data.made < data.total && (
          <ActionForm action={runCaseAudio} inline>
            <Button>지금 10건 만들기</Button>
          </ActionForm>
        )}
      </div>
    </section>
  );
}

async function CaseTable({ q, review, published, status }: { q: string; review: string; published: string; status: string }) {
  const qs = new URLSearchParams();
  if (q) qs.set("q", q);
  if (review) qs.set("review", review);
  if (published) qs.set("published", published);
  if (status) qs.set("status", status);
  let data: AdminCaseList;
  try {
    data = await adminGet<AdminCaseList>(`/cases?${qs}`);
  } catch (error) {
    if (error instanceof AdminApiError) return <ErrorBox message={error.message} />;
    throw error;
  }
  const count = (r: ReviewStatus) => data.counts.filter((c) => c.reviewStatus === r).reduce((n, c) => n + c.count, 0);
  const total = data.counts.reduce((n, c) => n + c.count, 0);
  const link = (r: string) => `/admin/cases?${new URLSearchParams({ ...(r && { review: r }), ...(q && { q }), ...(published && { published }), ...(status && { status }) })}`;

  return (
    <>
      <FilterTabs
        current={review}
        items={[
          { key: "", label: "전체", href: link(""), count: total },
          ...REVIEWS.map((r) => ({ key: r, label: REVIEW_LABEL[r], href: link(r), count: count(r) })),
        ]}
      />
      <p className="mb-3 text-sm text-muted">조건에 맞는 사건 <strong className="text-lg tabular-nums text-foreground">{data.items.length}</strong>건 표시 중</p>
      <form className="mb-4 flex flex-wrap gap-2">
        {review && <input type="hidden" name="review" value={review} />}
        <input name="q" defaultValue={q} placeholder="사건 제목이나 slug" className={`${inputClass} max-w-xs`} />
        <select name="published" defaultValue={published} className={`${inputClass} w-auto`}>
          <option value="">공개 여부 전체</option>
          <option value="true">공개 중</option>
          <option value="false">비공개</option>
        </select>
        <select name="status" defaultValue={status} aria-label="사건 상태" className={`${inputClass} w-auto`}>
          <option value="">사건 상태 전체</option><option value="IN_PROGRESS">수사 중</option><option value="ON_TRIAL">재판 중</option><option value="UNSOLVED">미제</option><option value="VERDICT">판결 확정</option><option value="CLOSED">수사 종결</option>
        </select>
        <button className="rounded-md border border-line bg-surface px-3 text-sm">찾기</button>
      </form>

      {data.items.length === 0 ? (
        <Empty>조건에 맞는 사건이 없습니다.</Empty>
      ) : (
        <>
        <ul className="space-y-3 md:hidden">{data.items.map(c => <li key={c.id} className="rounded-xl border border-line bg-surface p-4">
          <a href={`/admin/cases/${c.id}`} className="text-base font-bold text-foreground">{c.title}</a>
          <p className="mt-1 text-xs text-muted">{COUNTRY_LABEL[caseRoomCountry(c.country)]} · {CATEGORY_LABEL[c.category]}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2"><Badge color={REVIEW_COLOR[c.reviewStatus]}>{REVIEW_LABEL[c.reviewStatus]}</Badge><Badge color={caseStamp(c).color}>{caseStamp(c).label}</Badge><span className="text-xs text-muted">출처 {c.sourceCount}개</span><PublicationToggle item={c} /></div>
          <p className="mt-2 text-xs text-subtle">수정 {formatDateTime(c.updatedAt)}</p>
        </li>)}</ul>
        <div className="hidden overflow-x-auto rounded-lg border border-line bg-surface md:block">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-line text-left text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">사건</th>
                <th className="px-3 py-2.5 font-medium">검토</th>
                <th className="px-3 py-2.5 font-medium">공개</th>
                <th className="px-3 py-2.5 font-medium">상태</th>
                <th className="px-3 py-2.5 font-medium">출처</th>
                <th className="px-3 py-2.5 font-medium">수정일</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((c) => (
                <tr key={c.id} className="border-b border-line/60 last:border-0 hover:bg-background/60">
                  <td className="px-4 py-2.5">
                    <a href={`/admin/cases/${c.id}`} className="font-medium transition-opacity hover:opacity-70">
                      {c.title}
                    </a>
                    <p className="text-xs text-subtle">
                      {COUNTRY_LABEL[caseRoomCountry(c.country)]} · {CATEGORY_LABEL[c.category]} · {c.slug}
                    </p>
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge color={REVIEW_COLOR[c.reviewStatus]}>{REVIEW_LABEL[c.reviewStatus]}</Badge>
                  </td>
                  <td className="px-3 py-2.5"><PublicationToggle item={c} /></td>
                  <td className="px-3 py-2.5">
                    <Badge color={caseStamp(c).color}>{caseStamp(c).label}</Badge>
                  </td>
                  <td className={`px-3 py-2.5 tabular-nums ${c.sourceCount < 2 ? "text-clay-ink" : ""}`}>{c.sourceCount}</td>
                  <td className="px-3 py-2.5 text-xs text-muted">{formatDateTime(c.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </>
  );
}

function PublicationToggle({ item }: { item: AdminCaseRow }) {
  const hiddenByStatus = item.isPublished && (item.status === "IN_PROGRESS" || item.status === "ON_TRIAL");
  return (
    <ActionForm action={publishCase.bind(null, item.id, !item.isPublished, item.slug)} inline>
      <button type="submit" role="switch" aria-checked={item.isPublished} aria-label={`${item.title} 공개 설정`} className="inline-flex min-h-10 items-center gap-2 rounded-md text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jade">
        <span aria-hidden className={`relative h-5 w-9 rounded-full transition-colors ${item.isPublished ? "bg-jade-deep" : "bg-line"}`}><span className={`absolute left-0.5 top-0.5 size-4 rounded-full bg-white transition-transform ${item.isPublished ? "translate-x-4" : "translate-x-0"}`} /></span>
        <span>{item.isPublished ? "공개 설정" : "비공개"}</span>
      </button>
      {hiddenByStatus && <p className="text-xs text-muted">수사·재판 중 · 공개 화면에서 숨김</p>}
    </ActionForm>
  );
}
