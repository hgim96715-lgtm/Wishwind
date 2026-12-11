import type { Metadata } from "next";
import { Suspense } from "react";
import { addInstagramPost, deleteInstagramPost, linkInstagramPost, updateInstagramPost } from "@/app/admin/actions";
import { ActionForm, Button } from "@/components/admin/ActionForm";
import { InstagramAudienceView } from "@/components/admin/InstagramAudienceView";
import { InstagramPostFields } from "@/components/admin/InstagramPostFields";
import { Card, Empty, ErrorBox, PageTitle, Skeleton } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { AdminCaseList, InstagramPosts } from "@/lib/admin/types";

export const metadata: Metadata = { title: "게시물 관리" };
const KIND_LABEL = { STORY: "스토리", FEED: "피드", REEL: "릴스" } as const;
function todayInKst() { return new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10); }

export default function ManageInstagramPage() {
  return (
    <>
      <PageTitle title="게시물 관리" description="게시물을 직접 기록하고 기존 릴스와 사건을 연결합니다. 기록은 연도와 월별로 확인할 수 있습니다." />
      <div className="space-y-8"><Suspense fallback={<Skeleton />}><Records /></Suspense></div>
    </>
  );
}

async function Records() {
  let data: InstagramPosts;
  let cases: { slug: string; title: string }[] = [];
  let sync: { configured: boolean } | null = null;
  try {
    data = await adminGet<InstagramPosts>("/instagram/posts");
    sync = await adminGet<{ configured: boolean }>("/instagram/sync").catch(() => null);
    cases = ((await adminGet<AdminCaseList>("/cases?published=true").catch(() => null))?.items ?? []).map((c) => ({ slug: c.slug, title: c.title }));
  } catch (error) {
    if (error instanceof AdminApiError) return <ErrorBox message={error.message} />;
    throw error;
  }
  const today = todayInKst();
  const groups = new Map<string, Map<string, InstagramPosts["items"]>>();
  for (const post of [...data.items].sort((a, b) => b.postedOn.localeCompare(a.postedOn))) {
    const year = post.postedOn.slice(0, 4);
    const month = post.postedOn.slice(5, 7);
    if (!groups.has(year)) groups.set(year, new Map());
    const months = groups.get(year)!;
    if (!months.has(month)) months.set(month, []);
    months.get(month)!.push(post);
  }
  const years = [...groups.entries()];
  return (
    <>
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
        <p className="mt-1 text-sm text-muted">연도와 월을 열어 기록을 확인합니다. 최근 기록이 먼저 표시됩니다.</p>
        {years.length === 0 && <div className="mt-3"><Empty>기록한 게시물이 없습니다.</Empty></div>}
        <div className="mt-3 space-y-3">
          {years.map(([year, months], yearIndex) => (
            <details key={year} open={yearIndex === 0} className="rounded-xl border border-line bg-surface p-4">
              <summary className="cursor-pointer font-semibold">{year}년 · {[...months.values()].reduce((sum, posts) => sum + posts.length, 0)}건</summary>
              <div className="mt-3 space-y-3">
                {[...months.entries()].map(([month, posts], monthIndex) => (
                  <details key={month} open={yearIndex === 0 && monthIndex === 0} className="rounded-lg border border-line p-3">
                    <summary className="cursor-pointer text-sm font-semibold">{Number(month)}월 · {posts.length}건</summary>
                    <div className="mt-3 space-y-2">
          {posts.map((p) => (
            <Card key={p.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-subtle">{p.postedOn} · {KIND_LABEL[p.kind]}</p>
                  <p className="font-medium">{p.title}</p>
                  <p className="mt-1 text-xs text-muted tabular-nums">
                    도달 {p.reach.toLocaleString("ko-KR")} · 좋아요 {p.likes} · 저장 {p.saves} · 공유 {p.shares} · 프로필 {p.profileVisits} · 팔로워 +{p.followsGained}
                  </p>
                  {p.note && <p className="mt-1 text-xs text-subtle">{p.note}</p>}
                  {p.kind === "REEL" && (
                    <p className="mt-1 text-xs font-semibold">
                      <span className={p.caseSlug ? "text-jade-ink" : "text-subtle"}>{p.caseSlug ? "사건 연결됨" : "사건 미연결"}</span>
                      <span className="text-subtle"> · </span>
                      <span className={p.instagramMediaId ? "text-jade-ink" : "text-clay-ink"}>{p.instagramMediaId ? "릴스 연결됨 (사이트에서 재생)" : "릴스 미연결 (사이트에서 재생 안 됨)"}</span>
                    </p>
                  )}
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
                  </details>
                ))}
              </div>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
