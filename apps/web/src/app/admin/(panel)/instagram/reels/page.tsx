import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ReelsTrendChart } from "@/components/admin/ReelsTrendChart";
import { AnalysisNav } from "@/components/admin/AnalysisNav";
import { Card, Empty, ErrorBox, PageTitle, Skeleton } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { InstagramPostRow, InstagramPosts } from "@/lib/admin/types";

export const metadata: Metadata = { title: "릴스 분석" };

const fmt = (n: number, d = 0) => n.toLocaleString("ko-KR", { maximumFractionDigits: d });

export default function ReelsPage() {
  return (
    <>
      <PageTitle
        title="릴스 분석"
        description="릴스별 인사이트를 비교합니다. 자동 수집을 연결하거나 게시물 관리에서 직접 입력할 수 있습니다."
      />
      <AnalysisNav current="reels" />
      <Suspense fallback={<Skeleton />}>
        <Charts />
      </Suspense>
      <p className="mt-6 text-sm">
        <Link href="/admin/instagram" className="text-jade-ink underline">
          인스타 성과로 돌아가기
        </Link>
      </p>
    </>
  );
}

const label = (p: InstagramPostRow) => `${p.postedOn.slice(5)} · ${p.title}`;

async function Charts() {
  await connection();
  let data: InstagramPosts;
  try {
    data = await adminGet<InstagramPosts>("/instagram/posts");
  } catch (error) {
    if (error instanceof AdminApiError) return <ErrorBox message={error.message} />;
    throw error;
  }
  const reels = data.items.filter((p) => p.kind === "REEL").sort((a, b) => a.postedOn.localeCompare(b.postedOn));
  if (reels.length === 0) return <Empty>릴스 인사이트 기록이 없습니다. 게시물 관리에서 릴스를 기록해 주세요.</Empty>;

  const withSkip = reels.filter((r) => r.skipRate !== null);
  const withAverageWatch = reels.filter((r) => r.avgWatchSec !== null);

  const avgSkip = withSkip.length > 0 ? withSkip.reduce((n, r) => n + (r.skipRate ?? 0), 0) / withSkip.length : null;
  const withViews = reels.filter((r) => r.views !== null);
  const totalViews = withViews.reduce((n, r) => n + (r.views ?? 0), 0);
  const missingWatch = reels.filter((r) => r.avgWatchSec === null);
  const totalFollows = reels.reduce((n, r) => n + r.followsGained, 0);
  const totalVisits = reels.reduce((n, r) => n + r.profileVisits, 0);
  const totalLikes = reels.reduce((n, r) => n + r.likes, 0);
  const totalSaves = reels.reduce((n, r) => n + r.saves, 0);
  const totalShares = reels.reduce((n, r) => n + r.shares, 0);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="분석한 릴스" value={`${reels.length}개`} hint="표본이 적으면 해석에 주의" />
        <Stat label="기록된 조회" value={fmt(totalViews)} hint={`${withViews.length}/${reels.length}개 릴스 기준`} />
        <Stat label="평균 건너뛰기" value={avgSkip === null ? "-" : `${avgSkip.toFixed(1)}%`} hint="낮을수록 좋음" />
        <Stat label="총 반응" value={fmt(totalLikes + totalSaves + totalShares)} hint="좋아요+저장+공유" />
        <Stat label="기록된 새 팔로워" value={`+${fmt(totalFollows)}`} hint="미수집 값은 0일 수 있음" />
      </div>

      <Card className="border-jade-ink/30 bg-jade/5">
        <h2 className="font-semibold">분석 전 확인</h2>
        <p className="mt-2 text-sm leading-6 text-muted">평균 시청 시간 {withAverageWatch.length}/{reels.length}개. 수치의 수집 시점은 서로 다를 수 있습니다.</p>
        {missingWatch.length > 0 && <p className="mt-2 text-xs leading-5 text-muted">평균 시청 시간 확인 필요: {missingWatch.map((r) => r.postedOn.slice(5)).join(", ")} · <Link href="/admin/instagram/manage" className="font-semibold text-jade-ink underline">게시물 관리에서 확인</Link></p>}
      </Card>

      <ChartCard title="릴스별 조회 비교" note="게시 순서대로 각 릴스의 조회수를 비교합니다. 시간에 따른 한 영상의 조회 변화가 아니며 집계 시점은 다를 수 있습니다.">
        <ReelsTrendChart points={reels.map((r) => ({ id: r.id, day: r.postedOn, title: r.title, value: r.views }))} mode="bars" unit="회" color="#79a9df" empty="수집된 조회수가 없습니다." />
      </ChartCard>

      <ChartCard title="건너뛰기 비율" note="게시 순서별 건너뛰기 비율을 릴스마다 비교합니다. 기록되지 않은 값은 표시하지 않습니다.">
        <ReelsTrendChart points={reels.map((r) => ({ id: r.id, day: r.postedOn, title: r.title, value: r.skipRate }))} mode="dots" unit="%" color="#ee9580" empty="건너뛰기 비율 기록이 없습니다." />
      </ChartCard>

      <ChartCard title="평균 시청 시간" note="인스타그램이 제공한 평균 시청 시간입니다. 영상 길이가 없어도 수집된 값을 표시합니다.">
        <ReelsTrendChart points={reels.map((r) => ({ id: r.id, day: r.postedOn, title: r.title, value: r.avgWatchSec }))} mode="lollipop" unit="초" color="#82cdbb" empty="수집된 평균 시청 시간이 없습니다." />
      </ChartCard>

      <ChartCard title="기록된 반응과 방문" note="게시물 기록의 합계입니다. 확인되지 않은 값은 0일 수 있으며, 수집 기준이 달라 전환율이나 유입 경로로 해석할 수 없습니다.">
        <Bars
          rows={[
            { key: "v", label: "조회", value: totalViews, max: totalViews, text: fmt(totalViews), color: "#4f78a8" },
            { key: "l", label: "반응 (좋아요·저장·공유)", value: totalLikes + totalSaves + totalShares, max: totalViews, text: fmt(totalLikes + totalSaves + totalShares), color: "#3f8f84" },
            { key: "p", label: "프로필 방문", value: totalVisits, max: totalViews, text: fmt(totalVisits), color: "#a07a2c" },
            { key: "f", label: "새 팔로워", value: totalFollows, max: totalViews, text: fmt(totalFollows), color: "#b5543a" },
          ]}
        />
      </ChartCard>
    </div>
  );
}

function ChartCard({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <Card>
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 text-xs leading-5 text-muted">{note}</p>
      <div className="mt-4">{children}</div>
    </Card>
  );
}

function Bars({ rows, marker }: { rows: { key: string; label: string; value: number; max: number; text: string; color: string }[]; marker?: number }) {
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.key} className="rounded-lg border border-line/70 bg-background/40 px-3 py-2.5 text-sm">
          <div className="mb-2 flex items-start justify-between gap-3"><span className="min-w-0 break-words leading-5">{r.label}</span><strong className="shrink-0 tabular-nums">{r.text}</strong></div>
          <span className="relative block h-2.5 rounded-full bg-line/60">
            <span className="block h-2.5 rounded-full" style={{ width: `${Math.min(100, (r.value / (r.max || 1)) * 100)}%`, background: r.color }} />
            {marker !== undefined && <span className="absolute inset-y-[-2px] w-px bg-clay" style={{ left: `${marker}%` }} />}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-subtle">{hint}</p>}
    </Card>
  );
}
