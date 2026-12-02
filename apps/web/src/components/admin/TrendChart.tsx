"use client";

import { ResponsiveLine } from "@nivo/line";
import { Card } from "@/components/admin/ui";

type Point = { day: string; value: number };

export function TrendChart({ title, unit, description, points, empty }: { title: string; unit: string; description: string; points: Point[]; empty: string }) {
  const valid = points.filter(p => /^\d{4}-\d{2}-\d{2}$/.test(p.day) && Number.isFinite(p.value) && p.value >= 0).sort((a, b) => a.day.localeCompare(b.day));
  const first = valid[0], last = valid.at(-1);
  const data = [{ id: title, data: valid.map(p => ({ x: p.day, y: p.value })) }];
  return <Card>
    <h3 className="font-semibold">{title}</h3>
    <p className="mt-1 min-h-8 text-xs leading-4 text-muted">{description}</p>
    {!last ? <div className="flex h-48 items-center text-sm text-muted">{empty}</div> : <>
      <p className="mt-3 text-2xl font-bold tabular-nums">{last.value.toLocaleString("ko-KR")}{unit}</p>
      <p className="mt-1 text-xs text-muted">{last.day} 기준{valid.length === 1 ? " · 비교할 기록이 더 필요합니다" : ""}</p>
      <div className="mt-3 h-44" role="img" aria-label={`${title}, ${first.day} ${first.value}${unit}부터 ${last.day} ${last.value}${unit}`}>
        <ResponsiveLine data={data} margin={{ top: 12, right: 30, bottom: 32, left: 42 }}
          xScale={{ type: "time", format: "%Y-%m-%d", precision: "day", useUTC: true }}
          xFormat="time:%Y-%m-%d" yScale={{ type: "linear", min: 0, max: "auto", stacked: false }}
          axisBottom={{ format: "%m.%d", tickValues: valid.length < 2 ? [first.day] : "every 7 days", tickSize: 0, tickPadding: 10 }}
          axisLeft={{ tickSize: 0, tickPadding: 8, tickValues: 4, format: value => Number(value).toLocaleString("ko-KR") }}
          colors={["var(--jade-ink)"]} curve="linear" lineWidth={2.5} enableArea areaOpacity={0.09}
          pointSize={valid.length > 20 ? 3 : 6} pointColor="var(--surface)" pointBorderWidth={2} pointBorderColor={{ from: "seriesColor" }}
          enableGridX={false} enableGridY useMesh animate={false}
          theme={{ text: { fill: "var(--muted)", fontSize: 10 }, grid: { line: { stroke: "var(--line)", strokeWidth: 1 } }, tooltip: { container: { background: "var(--surface)", color: "var(--muted)", border: "1px solid var(--line)", borderRadius: 8 } } }}
          tooltip={({ point }) => <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg"><p className="text-muted">{String(point.data.xFormatted)}</p><strong>{Number(point.data.y).toLocaleString("ko-KR")}{unit}</strong></div>}
        />
      </div>
    </>}
  </Card>;
}
