import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { syncInstagram } from "@/app/admin/actions";
import { ActionForm, Button } from "@/components/admin/ActionForm";
import { AnalysisNav } from "@/components/admin/AnalysisNav";
import { Card, Empty, ErrorBox, PageTitle, Skeleton } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { InstagramPostRow, InstagramPosts } from "@/lib/admin/types";

export const metadata: Metadata = { title: "인스타 성과" };

function nowInKst() { return Date.now() + 9 * 3_600_000; }

type SyncStatus = { account: { activity: { follows: number | null; unfollows: number | null; since: string; until: string } | null; followers: number; previousFollowers: number | null; previousAt: string | null; syncedAt: string } | null; accountError: string | null; configured: boolean; enabled: boolean; lastResult: { at: string; created: number; updated: number; skipped: number; failed: number } | null; lastError: string | null };
const pct = (a: number, b: number) => (b > 0 ? `${((a / b) * 100).toFixed(1)}%` : "-");
const sum = (rows: InstagramPostRow[], k: keyof Pick<InstagramPostRow, "reach" | "likes" | "saves" | "shares" | "profileVisits" | "followsGained">) =>
  rows.reduce((n, r) => n + r[k], 0);

export default function InstagramPage() {
  return (
    <>
      <PageTitle
        title="인스타 성과"
        description="자동 수집된 게시물 성과와 릴스별 분석을 확인합니다."
      />
      <AnalysisNav current="instagram" />
      <div className="space-y-8">
        <Suspense fallback={<Skeleton />}>
          <Dashboard />
        </Suspense>
        <Card>
          <h2 className="font-semibold">릴스 분석 차트</h2>
          <p className="mt-1 text-sm text-muted">조회수, 평균 시청 시간, 건너뛰기 비율을 릴스별로 비교합니다.</p>
          <Link href="/admin/instagram/reels" className="mt-3 inline-block text-xs font-medium text-jade-ink hover:opacity-70">
            릴스 분석 열기
          </Link>
        </Card>
        <Card>
          <h2 className="font-semibold">릴스 만들기</h2>
          <p className="mt-1 text-sm text-muted">게시물을 기록하고 수정하며 올린 날의 사이트 방문을 확인합니다.</p>
          <Link href="/admin/instagram/manage" className="mt-3 inline-block text-xs font-medium text-jade-ink hover:opacity-70">릴스 만들기 열기</Link>
        </Card>
        <Card>
          <h2 className="font-semibold">성장 계획</h2>
          <p className="mt-1 text-sm text-muted">게시 현황과 후원·공익 협업을 위한 준비를 확인합니다.</p>
          <Link href="/admin/growth" className="mt-3 inline-block text-xs font-medium text-jade-ink hover:opacity-70">
            성장 계획 열기
          </Link>
        </Card>
      </div>
    </>
  );
}

async function Dashboard() {
  let data: InstagramPosts;
  let sync: SyncStatus | null = null;
  try {
    data = await adminGet<InstagramPosts>("/instagram/posts");
    sync = await adminGet<SyncStatus>("/instagram/sync").catch(() => null);
  } catch (error) {
    if (error instanceof AdminApiError) return <ErrorBox message={error.message} />;
    throw error;
  }

  const nowKst = nowInKst();
  const today = new Date(nowKst).toISOString().slice(0, 10);
  const since = new Date(nowKst - 29 * 86_400_000).toISOString().slice(0, 10);
  const recent = data.items.filter((p) => p.postedOn >= since && p.postedOn <= today);
  const maxReach = Math.max(1, ...recent.map((p) => p.reach));

  return (
    <>
      <Card>
        <h2 className="font-semibold">인스타그램 자동 수집</h2>
        <p className="mt-1 text-sm text-muted">{!sync ? "연결 상태를 확인할 수 없습니다." : !sync.configured ? "아직 연결되지 않았습니다. Meta 개발자 앱과 Instagram 액세스 토큰 설정이 필요합니다." : sync.enabled ? "자동 수집이 켜져 있습니다." : "토큰이 설정되어 있습니다. 자동 수집은 꺼져 있습니다."}</p>
        {sync?.lastResult && <p className="mt-1 text-xs text-muted">최근 수집: {new Date(sync.lastResult.at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })} · 새 릴스 {sync.lastResult.created}개 · 갱신 {sync.lastResult.updated}개 · 확인 필요 {sync.lastResult.skipped}개 · 실패 {sync.lastResult.failed}개</p>}
        {sync?.lastError && <p className="mt-1 text-xs text-clay-ink">{sync.lastError}</p>}
        <p className="mt-1 text-xs text-subtle">기존 수동 기록과 날짜가 겹치면 덮어쓰지 않습니다. 수집되지 않은 항목은 기존 값을 유지합니다. 수집 결과는 서버 재시작 시 초기화됩니다.</p>
        {sync?.configured && <div className="mt-3"><ActionForm action={syncInstagram}><Button tone="primary">지금 수집</Button></ActionForm></div>}
      </Card>
      <section>
        <h2 className="text-lg font-semibold">계정 팔로워</h2>
        <p className="mt-1 text-xs leading-5 text-muted">인스타그램 계정 전체 기준 · 릴스별 팔로우 전환과는 다릅니다.</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Stat label="현재 팔로워" value={sync?.account ? `${sync.account.followers.toLocaleString("ko-KR")}명` : "확인 필요"} hint={sync?.account ? `수집 ${new Date(sync.account.syncedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}` : "Meta 응답을 기다리는 중"} />
          <Stat label="직전 수집 대비 순변화" value={sync?.account?.previousFollowers != null ? `${sync.account.followers - sync.account.previousFollowers > 0 ? "+" : ""}${(sync.account.followers - sync.account.previousFollowers).toLocaleString("ko-KR")}명` : "비교 기록 없음"} hint={sync?.account?.previousAt ? `직전 수집 ${new Date(sync.account.previousAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}` : "두 번 이상 수집하면 비교 가능"} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Stat label="최근 30일 팔로우" value={sync?.account?.activity?.follows != null ? `${sync.account.activity.follows.toLocaleString("ko-KR")}명` : "제공되지 않음"} hint="Meta 계정 인사이트 기준" />
          <Stat label="최근 30일 팔로우 해제" value={sync?.account?.activity?.unfollows != null ? `${sync.account.activity.unfollows.toLocaleString("ko-KR")}명` : "제공되지 않음"} hint="Meta 계정 인사이트 기준" />
        </div>
        <p className="mt-2 text-xs leading-5 text-muted">순변화는 두 시점의 팔로워 수 차이입니다. 팔로우·팔로우 해제는 Meta가 해당 지표를 제공할 때만 표시하며, 제공되지 않은 값은 0이 아닙니다.</p>
        {sync?.accountError && <p role="alert" className="mt-2 text-xs text-clay-ink">{sync.accountError} 마지막으로 수집한 값이 있다면 위에 표시합니다.</p>}
      </section>
      <section>
        <h2 className="text-lg font-semibold">최근 30일 성과</h2>
        <p className="mt-1 text-xs leading-5 text-muted">게시일 기준 최근 30일 · 게시물별 누적 수치의 합계 · 도달 인원 중복 가능</p>
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Stat label="게시물" value={`${recent.length}개`} />
          <Stat label="총 도달" value={sum(recent, "reach").toLocaleString("ko-KR")} />
          <Stat label="저장률" value={pct(sum(recent, "saves"), sum(recent, "reach"))} hint="저장 ÷ 도달" />
          <Stat label="기록된 프로필 방문" value={sum(recent, "profileVisits").toLocaleString("ko-KR")} hint="미수집 값은 0일 수 있음" />
          <Stat label="기록된 새 팔로워" value={`+${sum(recent, "followsGained").toLocaleString("ko-KR")}`} hint="계정 전체 팔로워 수 아님" />
        </div>
      </section>


      <section>
        <h2 className="text-lg font-semibold">게시물별 도달</h2>
        {recent.length === 0 ? (
          <div className="mt-3">
            <Empty>최근 30일에 기록한 게시물이 없습니다.</Empty>
          </div>
        ) : (
          <ul className="mt-3 space-y-2">
            {recent.slice(0, 12).map((p) => (
              <li key={p.id} className="rounded-xl border border-line bg-surface p-3 text-sm">
                <div className="flex items-start justify-between gap-3"><span className="min-w-0"><span className="mr-2 text-xs tabular-nums text-muted">{p.postedOn.slice(5)}</span>{p.title}</span><strong className="shrink-0 tabular-nums">{p.reach.toLocaleString("ko-KR")}명</strong></div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-line/60"><div className="h-full rounded-full bg-jade-deep" style={{ width: `${(p.reach / maxReach) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        )}
      </section>


    </>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <p className="text-xs text-subtle">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-subtle">{hint}</p>}
    </Card>
  );
}
