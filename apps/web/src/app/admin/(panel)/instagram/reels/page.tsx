import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Card, Empty, ErrorBox, PageTitle, Skeleton } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { InstagramPostRow, InstagramPosts } from "@/lib/admin/types";

export const metadata: Metadata = { title: "릴스 분석" };

const COLORS = ["#3f8f84", "#b5543a", "#4f78a8", "#a07a2c", "#7a5ea8", "#5b8a3c"];
const fmt = (n: number, d = 0) => n.toLocaleString("ko-KR", { maximumFractionDigits: d });

export default function ReelsPage() {
  return (
    <>
      <PageTitle
        title="릴스 분석"
        description="릴스별 인사이트를 비교합니다. 자동 수집을 연결하거나 인스타 성과에서 직접 입력할 수 있습니다."
      />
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

const label = (p: InstagramPostRow) => `${p.postedOn.slice(5)} ${p.title.length > 16 ? `${p.title.slice(0, 16)}…` : p.title}`;

async function Charts() {
  await connection();
  let data: InstagramPosts;
  try {
    data = await adminGet<InstagramPosts>("/instagram/posts");
  } catch (error) {
    if (error instanceof AdminApiError) return <ErrorBox message={error.message} />;
    throw error;
  }
  const reels = data.items.filter((p) => p.kind === "REEL" && (p.views ?? p.reach) > 0).sort((a, b) => a.postedOn.localeCompare(b.postedOn));
  if (reels.length === 0) return <Empty>릴스 인사이트 기록이 없습니다. 인스타 성과에서 릴스를 기록해 주세요.</Empty>;

  const withSkip = reels.filter((r) => r.skipRate !== null);
  const withWatch = reels.filter((r) => r.avgWatchSec !== null && r.durationSec);
  const withCurve = reels.filter((r) => r.retention && r.retention.length > 1);
  const withSrc = reels.filter((r) => r.srcReels !== null || r.srcExplore !== null || r.srcProfile !== null || r.srcFollow !== null);
  const maxViews = Math.max(1, ...reels.map((r) => r.views ?? r.reach));

  const avgSkip = withSkip.length > 0 ? withSkip.reduce((n, r) => n + (r.skipRate ?? 0), 0) / withSkip.length : null;
  const totalViews = reels.reduce((n, r) => n + (r.views ?? r.reach), 0);
  const totalFollows = reels.reduce((n, r) => n + r.followsGained, 0);
  const totalVisits = reels.reduce((n, r) => n + r.profileVisits, 0);
  const totalLikes = reels.reduce((n, r) => n + r.likes, 0);
  const totalSaves = reels.reduce((n, r) => n + r.saves, 0);
  const totalShares = reels.reduce((n, r) => n + r.shares, 0);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="분석한 릴스" value={`${reels.length}개`} hint="표본이 적으면 해석에 주의" />
        <Stat label="총 조회" value={fmt(totalViews)} />
        <Stat label="평균 건너뛰기" value={avgSkip === null ? "-" : `${avgSkip.toFixed(1)}%`} hint="낮을수록 좋음" />
        <Stat label="총 반응" value={fmt(totalLikes + totalSaves + totalShares)} hint="좋아요+저장+공유" />
        <Stat label="새 팔로워" value={`+${fmt(totalFollows)}`} />
      </div>

      <ChartCard title="릴스별 조회" note="각 릴스의 조회수를 비교합니다. 집계 시점이 다를 수 있습니다.">
        <Bars rows={reels.map((r) => ({ key: r.id, label: label(r), value: r.views ?? r.reach, max: maxViews, text: fmt(r.views ?? r.reach), color: "#4f78a8" }))} />
      </ChartCard>

      <ChartCard title="건너뛰기 비율" note="릴스 시작 후 3초 이내 건너뛴 비율입니다. 빨간 선은 비교용 70%입니다.">
        {withSkip.length === 0 ? (
          <Empty>건너뛰기 비율 기록이 없습니다.</Empty>
        ) : (
          <Bars rows={withSkip.map((r) => ({ key: r.id, label: label(r), value: r.skipRate ?? 0, max: 100, text: `${(r.skipRate ?? 0).toFixed(1)}%`, color: (r.skipRate ?? 0) > 70 ? "#b5543a" : "#3f8f84" }))} marker={70} />
        )}
      </ChartCard>

      <ChartCard title="평균 시청 시간 ÷ 영상 길이" note="평균 재생 시간을 영상 길이와 비교합니다. 반복 재생이 포함될 수 있습니다.">
        {withWatch.length === 0 ? (
          <Empty>평균 조회 시간과 영상 길이 기록이 없습니다.</Empty>
        ) : (
          <Bars rows={withWatch.map((r) => ({ key: r.id, label: label(r), value: ((r.avgWatchSec ?? 0) / (r.durationSec ?? 1)) * 100, max: 100, text: `${r.avgWatchSec}초 / ${r.durationSec}초 (${(((r.avgWatchSec ?? 0) / (r.durationSec ?? 1)) * 100).toFixed(0)}%)`, color: "#a07a2c" }))} />
        )}
      </ChartCard>

      <ChartCard title="시청 유지 곡선" note="재생 후 시간이 지나며 남은 시청자 비율입니다. 점선은 3초. 초반의 이탈 정도를 비교할 수 있습니다. (그래프에서 읽은 근사값)">
        {withCurve.length === 0 ? <Empty>유지 곡선 기록이 없습니다.</Empty> : <Curves reels={withCurve} />}
      </ChartCard>

      <ChartCard title="조회 출처" note="릴스 탭·탐색 탭이 높으면 추천으로 노출되는 중입니다. 팔로워 비율이 낮은 것은 아직 팔로워가 거의 없기 때문입니다.">
        {withSrc.length === 0 ? (
          <Empty>조회 출처 기록이 없습니다.</Empty>
        ) : (
          <div className="space-y-2">
            {withSrc.map((r) => {
              const parts = [
                ["릴스 탭", r.srcReels, COLORS[0]],
                ["탐색 탭", r.srcExplore, COLORS[2]],
                ["프로필", r.srcProfile, COLORS[3]],
                ["팔로워 등", r.srcFollow, COLORS[4]],
              ] as const;
              return (
                <div key={r.id} className="text-sm">
                  <p className="text-xs text-muted">{label(r)}</p>
                  <div className="mt-1 flex h-4 overflow-hidden rounded-full bg-line/60">
                    {parts.map(([name, v, c]) => (v ? <span key={name} title={`${name} ${v}%`} style={{ width: `${v}%`, background: c }} /> : null))}
                  </div>
                </div>
              );
            })}
            <p className="flex flex-wrap gap-3 pt-1 text-xs text-muted">
              {[["릴스 탭", COLORS[0]], ["탐색 탭", COLORS[2]], ["프로필", COLORS[3]], ["팔로워 등", COLORS[4]]].map(([n, c]) => (
                <span key={n} className="inline-flex items-center gap-1">
                  <span className="size-2 rounded-full" style={{ background: c }} />
                  {n}
                </span>
              ))}
            </p>
          </div>
        )}
      </ChartCard>

      <ChartCard title="조회에서 팔로우까지" note="기록된 값의 합계입니다. 확인되지 않은 값이 0으로 입력된 경우 실제 수치와 다를 수 있습니다.">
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
      <p className="mt-1 text-xs text-muted">{note}</p>
      <div className="mt-3">{children}</div>
    </Card>
  );
}

function Bars({ rows, marker }: { rows: { key: string; label: string; value: number; max: number; text: string; color: string }[]; marker?: number }) {
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.key} className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-3 text-xs sm:grid-cols-[12rem_1fr_auto]">
          <span className="truncate text-muted">{r.label}</span>
          <span className="relative h-3 rounded-full bg-line/60">
            <span className="block h-3 rounded-full" style={{ width: `${Math.min(100, (r.value / (r.max || 1)) * 100)}%`, background: r.color }} />
            {marker !== undefined && <span className="absolute inset-y-[-2px] w-px bg-clay" style={{ left: `${marker}%` }} />}
          </span>
          <span className="tabular-nums">{r.text}</span>
        </li>
      ))}
    </ul>
  );
}

function Curves({ reels }: { reels: InstagramPostRow[] }) {
  const W = 420;
  const H = 200;
  const pad = { l: 34, r: 10, t: 10, b: 24 };
  const maxT = Math.max(...reels.map((r) => Math.max(...(r.retention ?? []).map((x) => x.t), r.durationSec ?? 0)), 5);
  const x = (t: number) => pad.l + (t / maxT) * (W - pad.l - pad.r);
  const y = (p: number) => pad.t + (1 - p / 100) * (H - pad.t - pad.b);
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="릴스별 시청 유지 곡선" className="w-full max-w-xl">
        {[0, 50, 100].map((p) => (
          <g key={p}>
            <line x1={pad.l} x2={W - pad.r} y1={y(p)} y2={y(p)} stroke="currentColor" strokeOpacity={0.12} />
            <text x={pad.l - 6} y={y(p) + 3} textAnchor="end" fontSize={9} fill="currentColor" fillOpacity={0.6}>{p}%</text>
          </g>
        ))}
        <line x1={x(3)} x2={x(3)} y1={pad.t} y2={H - pad.b} stroke="#b5543a" strokeDasharray="3 3" />
        <text x={x(3) + 3} y={pad.t + 9} fontSize={9} fill="#b5543a">3초</text>
        {[0, Math.round(maxT / 2), Math.round(maxT)].map((t) => (
          <text key={t} x={x(t)} y={H - 8} textAnchor="middle" fontSize={9} fill="currentColor" fillOpacity={0.6}>{t}초</text>
        ))}
        {reels.map((r, i) => (
          <polyline key={r.id} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth={2} strokeLinejoin="round" points={[...(r.retention ?? [])].sort((a, b) => a.t - b.t).map((pt) => `${x(pt.t)},${y(pt.p)}`).join(" ")} />
        ))}
      </svg>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {reels.map((r, i) => (
          <span key={r.id} className="inline-flex items-center gap-1">
            <span className="h-0.5 w-4" style={{ background: COLORS[i % COLORS.length] }} />
            {label(r)}
          </span>
        ))}
      </p>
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
