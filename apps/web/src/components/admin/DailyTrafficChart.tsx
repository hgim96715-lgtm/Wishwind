"use client";

import { ResponsiveLine } from "@nivo/line";
import type { Analytics } from "@/lib/admin/types";

function MetricChart({ daily, metric, label, unit, color }: { daily: Analytics["daily"]; metric: "visitors" | "views"; label: string; unit: string; color: string }) {
  const data = [{ id: label, data: daily.map(row => ({ x: row.day, y: row[metric] })) }];
  const ticks = daily.length <= 7 ? "every day" : daily.length <= 31 ? "every 7 days" : "every 21 days";
  const first = daily[0], last = daily.at(-1);
  return <div className="min-w-0 rounded-xl border border-line bg-background/40 p-3 sm:p-4">
    <div className="flex items-center gap-2 text-sm font-semibold"><span aria-hidden className="size-2.5 rounded-full" style={{ background: color }} />{label}</div>
    <p className="mt-1 text-xs leading-5 text-muted">{metric === "visitors" ? "날짜별 방문자 추정치" : "날짜별 페이지를 연 횟수"} · {unit}</p>
    {daily.length === 1 && <p className="mt-2 text-lg font-bold tabular-nums" style={{ color }}>{daily[0][metric].toLocaleString("ko-KR")}{unit}</p>}
    <div className="mt-3 h-48 sm:h-56" role="img" aria-label={`${label} 일별 추이: ${first?.day ?? ""}부터 ${last?.day ?? ""}까지`}>
      <ResponsiveLine data={data} margin={{ top: 12, right: 20, bottom: 32, left: 45 }}
        xScale={{ type: "time", format: "%Y-%m-%d", precision: "day", useUTC: true }} xFormat="time:%Y-%m-%d"
        yScale={{ type: "linear", min: 0, max: "auto", stacked: false }}
        axisBottom={{ format: "%m.%d", tickValues: daily.length === 1 ? [daily[0].day] : ticks, tickSize: 0, tickPadding: 9 }}
        axisLeft={{ tickSize: 0, tickPadding: 7, tickValues: 4, format: value => Number(value).toLocaleString("ko-KR") }}
        colors={[color]} lineWidth={2.5} curve="linear" enableArea areaOpacity={0.08} animate={false}
        pointSize={daily.length === 1 ? 11 : daily.length > 31 ? 3 : 7} pointColor={{ from: "seriesColor" }} pointBorderWidth={2} pointBorderColor="var(--surface)"
        enableGridX={false} enableGridY useMesh
        theme={{ text: { fill: "var(--muted)", fontSize: 10 }, grid: { line: { stroke: "var(--line)", strokeWidth: 1 } }, tooltip: { container: { background: "var(--surface)", color: "var(--foreground)", border: "1px solid var(--line)", borderRadius: 8 } } }}
        tooltip={({ point }) => <div className="w-max max-w-[60vw] whitespace-nowrap rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg"><p className="text-muted">{String(point.data.xFormatted)}</p><strong className="block">{label} {Number(point.data.y).toLocaleString("ko-KR")}{unit}</strong></div>}
      />
    </div>
  </div>;
}

export function DailyTrafficChart({ daily }: { daily: Analytics["daily"] }) {
  const activeDays = daily.filter(row => row.views > 0).length;
  const peak = daily.reduce<Analytics["daily"][number] | null>((best, row) => !best || row.views > best.views ? row : best, null);
  if (!daily.length) return <p className="text-sm text-muted">선택한 기간의 기록이 없습니다.</p>;
  return <div>
    <div className="mb-4 flex flex-wrap gap-x-6 gap-y-2 rounded-lg bg-background/60 px-4 py-3 text-sm">
      <p><span className="text-subtle">방문이 있었던 날</span> <strong className="ml-1 tabular-nums">{activeDays}일</strong></p>
      <p><span className="text-subtle">조회가 가장 많았던 날</span> <strong className="ml-1 tabular-nums">{peak && peak.views > 0 ? `${peak.day.slice(5).replace("-", ".")} · ${peak.views.toLocaleString("ko-KR")}번` : "아직 없음"}</strong></p>
    </div>
    <div className="grid gap-3 lg:grid-cols-2">
      <MetricChart daily={daily} metric="visitors" label="방문자" unit="명" color="var(--jade-ink)" />
      <MetricChart daily={daily} metric="views" label="페이지 조회" unit="번" color="var(--brand-fg)" />
    </div>
    <p className="mt-3 text-xs leading-5 text-muted">두 차트의 세로 눈금은 각각 다릅니다. 방문자는 하루 단위 추정치이며, 날짜별 값을 눌러 확인할 수 있습니다.</p>
    <details className="mt-3 text-xs text-muted"><summary className="cursor-pointer">날짜별 숫자 보기</summary><ul className="mt-2 max-h-48 space-y-1 overflow-y-auto">{daily.map(row => <li key={row.day}>{row.day} · 방문자 {row.visitors.toLocaleString("ko-KR")}명 · 페이지 조회 {row.views.toLocaleString("ko-KR")}번</li>)}</ul></details>
  </div>;
}
