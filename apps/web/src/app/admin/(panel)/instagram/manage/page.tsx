import type { Metadata } from "next";
import { Suspense } from "react";
import { addInstagramPost, deleteInstagramPost, linkInstagramPost, updateInstagramPost } from "@/app/admin/actions";
import { ActionForm, Button } from "@/components/admin/ActionForm";
import { InstagramAudienceView } from "@/components/admin/InstagramAudienceView";
import { InstagramPostFields } from "@/components/admin/InstagramPostFields";
import { Card, Empty, ErrorBox, PageTitle, Skeleton } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { AdminCaseList, Analytics, InstagramPosts } from "@/lib/admin/types";

export const metadata: Metadata = { title: "게시물 관리" };
const KIND_LABEL = { STORY: "스토리", FEED: "피드", REEL: "릴스" } as const;
function todayInKst() { return new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10); }

export default function ManageInstagramPage() {
  return (
    <>
      <PageTitle title="게시물 관리" description="게시물을 직접 기록하고 기존 릴스와 사건을 연결합니다. 올린 날의 사이트 방문도 확인할 수 있습니다." />
      <div className="space-y-8"><Suspense fallback={<Skeleton />}><Records /></Suspense></div>
    </>
  );
}

async function Records() {
  let data: InstagramPosts;
  let daily: Analytics["daily"] = [];
  let cases: { slug: string; title: string }[] = [];
  let sync: { configured: boolean } | null = null;
  try {
    data = await adminGet<InstagramPosts>("/instagram/posts");
    sync = await adminGet<{ configured: boolean }>("/instagram/sync").catch(() => null);
    daily = (await adminGet<Analytics>("/analytics?days=60").catch(() => null))?.daily ?? [];
    cases = ((await adminGet<AdminCaseList>("/cases?published=true").catch(() => null))?.items ?? []).map((c) => ({ slug: c.slug, title: c.title }));
  } catch (error) {
    if (error instanceof AdminApiError) return <ErrorBox message={error.message} />;
    throw error;
  }
  const today = todayInKst();
  const viewsByDay = new Map(daily.map((d) => [d.day, d.views]));
  const avgViews = daily.length > 0 ? daily.reduce((n, d) => n + d.views, 0) / daily.length : 0;
  return (
    <>
      <section>
        <h2 className="text-lg font-semibold">올린 날 사이트 방문</h2>
        <p className="mt-1 text-sm text-muted">게시 당일 사이트 조회수를 최근 60일 하루 평균과 비교합니다. 게시물이 방문을 일으켰다는 뜻은 아닙니다.</p>
        <div className="mt-3 space-y-2">
          {data.items.slice(0, 10).map((p) => {
            const views = viewsByDay.get(p.postedOn);
            const diff = views !== undefined && avgViews > 0 ? Math.round(((views - avgViews) / avgViews) * 100) : null;
            return (
              <div key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-line px-3 py-2 text-sm">
                <span className="text-xs text-subtle tabular-nums">{p.postedOn}</span>
                <span className="min-w-0 flex-1 truncate">{p.title}</span>
                <span className="text-xs tabular-nums text-muted">
                  {views === undefined ? "기록 없음" : `${views.toLocaleString("ko-KR")}회`}
                  {diff !== null && (
                    <span className={diff >= 0 ? "ml-2 text-jade-ink" : "ml-2 text-clay-ink"}>
                      평균보다 {diff >= 0 ? "+" : ""}{diff}%
                    </span>
                  )}
                </span>
              </div>
            );
          })}
          {data.items.length === 0 && <Empty>기록한 게시물이 없습니다.</Empty>}
        </div>
      </section>

      <details className="rounded-xl border border-line bg-surface p-5">
        <summary className="cursor-pointer font-semibold">게시물 직접 기록하기</summary>
        <p className="mt-1 text-sm text-muted">
          홈 ‘방금 릴스에서 보셨나요?’도 여기서 정합니다. 새 릴스를 기록할 때 ‘다룬 사건’을 고르고 기록을 누르면 홈에 나옵니다. 이미 기록한 릴스는 아래 목록의 ‘수정’에서 사건을 바꾸거나 비울 수 있고, 최근에 올린 릴스 순서로 최대 6건이 보입니다.
        </p>
        <div className="mt-3">
          <ActionForm action={addInstagramPost}>
            <InstagramPostFields cases={cases} today={today} />
            <Button tone="primary">기록</Button>
          </ActionForm>
        </div>
      </details>


      <section>
        <h2 className="text-lg font-semibold">기록한 게시물</h2>
        <div className="mt-3 space-y-2">
          {data.items.map((p) => (
            <Card key={p.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-subtle">{p.postedOn} · {KIND_LABEL[p.kind]}</p>
                  <p className="font-medium">{p.title}</p>
                  <p className="mt-1 text-xs text-muted tabular-nums">
                    도달 {p.reach.toLocaleString("ko-KR")} · 좋아요 {p.likes} · 저장 {p.saves} · 공유 {p.shares} · 프로필 {p.profileVisits} · 팔로워 +{p.followsGained}
                  </p>
                  {p.note && <p className="mt-1 text-xs text-subtle">{p.note}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <ActionForm action={deleteInstagramPost.bind(null, p.id)} confirmMessage="이 기록을 삭제할까요?" inline>
                    <Button tone="danger">삭제</Button>
                  </ActionForm>
                </div>
              </div>
              <InstagramAudienceView audience={p.audience} />
              {sync?.configured && p.kind === "REEL" && !p.instagramMediaId && <details className="mt-3 rounded-md border border-line px-3 py-2">
                <summary className="cursor-pointer text-sm font-medium">기존 릴스 연결</summary>
                <p className="mt-2 text-xs text-muted">이 기록에 해당하는 인스타그램 릴스 링크를 입력합니다. 연결된 계정에서만 찾습니다.</p>
                <ActionForm action={linkInstagramPost.bind(null, p.id)}>
                  <input name="url" type="url" required placeholder="https://www.instagram.com/reel/.../" aria-label="인스타그램 릴스 링크" className="mt-2 w-full rounded-md border border-line bg-transparent px-3 py-2 text-sm" />
                  <Button tone="primary">연결</Button>
                </ActionForm>
              </details>}
              <details className="mt-3 rounded-md border border-line px-3 py-2">
                <summary className="cursor-pointer text-sm font-medium">수정</summary>
                <div className="mt-3">
                  <ActionForm action={updateInstagramPost.bind(null, p.id)}>
                    <InstagramPostFields post={p} cases={cases} />
                    <Button tone="primary">저장</Button>
                  </ActionForm>
                </div>
              </details>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}
