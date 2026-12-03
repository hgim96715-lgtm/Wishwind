"use client";

import { ResponsiveBar, type BarDatum } from "@nivo/bar";
import { ResponsiveLine } from "@nivo/line";
import { createPortal } from "react-dom";
import { useState, type PointerEvent } from "react";

type ReelPoint = { id: string; day: string; title: string; value: number | null };
type Mode = "bars" | "dots" | "lollipop";

export function ReelsTrendChart({ points, unit, color, empty, mode }: { points: ReelPoint[]; unit: string; color: string; empty: string; mode: Mode }) {
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const rememberPointer = (event: PointerEvent<HTMLDivElement>) => setPointer({ x: event.clientX, y: event.clientY });
  const available = points.filter((point) => point.value !== null);
  if (!available.length) return <p className="text-sm text-muted">{empty}</p>;

  const indexed = points.map((point, index) => ({ ...point, index: String(index + 1) }));
  const step = Math.max(1, Math.ceil(points.length / 7));
  const ticks = indexed.filter((_, index) => index % step === 0 || index === points.length - 1).map((point) => point.index);
  const formatValue = (value: number) => `${value.toLocaleString("ko-KR", { maximumFractionDigits: 1 })}${unit}`;
  const formatDate = (value: string | number) => points[Number(value) - 1]?.day.slice(5).replace("-", ".") ?? "";
  const theme = { text: { fill: "var(--muted)", fontSize: 11 }, grid: { line: { stroke: "var(--line)", strokeWidth: 1 } } };
  const tooltip = (reel: ReelPoint | undefined) => reel && reel.value !== null && typeof document !== "undefined" ? createPortal(<div className="pointer-events-none fixed z-50 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface px-4 py-3 text-sm shadow-xl" ref={(element) => { if (!element) return; const bounds = element.getBoundingClientRect(); element.style.left = `${Math.max(8, Math.min(pointer.x + 14, window.innerWidth - bounds.width - 8))}px`; element.style.top = `${Math.max(8, Math.min(pointer.y + 14, window.innerHeight - bounds.height - 8))}px`; }} style={{ left: pointer.x + 14, top: pointer.y + 14 }}><p className="text-muted">{reel.day}</p><p className="mt-1 break-words font-semibold">{reel.title}</p><p className="mt-1 font-bold" style={{ color }}>{formatValue(reel.value)}</p></div>, document.body) : null;

  return <div>
    {available.length === 1 && <p className="mb-2 text-sm font-semibold" style={{ color }}>{formatValue(available[0].value!)} <span className="font-normal text-muted">· 비교할 기록이 더 필요합니다</span></p>}
    <p className="mb-2 text-xs text-muted">게시 순서 · {mode === "bars" ? "막대" : "점"}을 누르거나 가리키면 제목과 수치를 확인할 수 있습니다.</p>
    <div className="overflow-x-auto" onPointerMoveCapture={rememberPointer} onPointerDownCapture={rememberPointer}><div className="h-64 sm:h-72" style={{ minWidth: Math.max(520, points.length * 30) }} role="img" aria-label={`게시 순서별 릴스 수치. 전체 ${points.length}개 중 ${available.length}개 기록됨`}>
      {mode === "bars" ? <ResponsiveBar data={indexed.map((p): BarDatum => p.value === null ? { index: p.index } : { index: p.index, value: p.value })} keys={["value"]} indexBy="index" margin={{ top: 16, right: 22, bottom: 45, left: 55 }} padding={0.38} colors={[color]} borderRadius={4} enableLabel={false} enableGridX={false}
        axisBottom={{ tickValues: ticks, tickSize: 0, tickPadding: 10, format: formatDate }} axisLeft={{ tickSize: 0, tickPadding: 8, tickValues: 5 }} theme={theme} animate={false}
        tooltip={({ indexValue }) => tooltip(points[Number(indexValue) - 1])} /> : <ResponsiveLine data={[{ id: "릴스별 기록", data: indexed.map((p) => ({ x: p.index, y: p.value })) }]} margin={{ top: 16, right: 22, bottom: 45, left: 55 }}
        xScale={{ type: "point" }} yScale={{ type: "linear", min: 0, max: "auto", stacked: false }}
        axisBottom={{ tickValues: ticks, tickSize: 0, tickPadding: 10, format: formatDate }} axisLeft={{ tickSize: 0, tickPadding: 8, tickValues: 5, format: (value) => Number(value).toLocaleString("ko-KR", { maximumFractionDigits: 1 }) }}
        colors={[color]} lineWidth={0} layers={mode === "lollipop" ? ["grid", "axes", ({ points: plotted, innerHeight }) => <g>{plotted.map((point) => <line key={point.id} x1={point.x} x2={point.x} y1={point.y} y2={innerHeight} stroke={color} strokeOpacity={0.45} strokeWidth={3} />)}</g>, "points", "mesh"] : ["grid", "axes", "points", "mesh"]}
        pointSize={mode === "lollipop" ? 10 : 12} pointColor={color} pointBorderWidth={0} enableGridX={false} useMesh animate={false} theme={theme}
        tooltip={({ point }) => tooltip(points[Number(point.data.x) - 1])} />}
    </div></div>
    {points.length > 20 && <p className="mt-2 text-xs text-muted">가로로 밀어 다른 릴스를 확인할 수 있습니다.</p>}
    <details className="mt-3 text-xs text-muted"><summary className="cursor-pointer">릴스별 수치 보기</summary><ul className="mt-2 max-h-52 space-y-2 overflow-y-auto">{points.map((point) => <li key={point.id} className="flex justify-between gap-3"><span>{point.day} · {point.title}</span><strong className="shrink-0 text-foreground">{point.value === null ? "수집되지 않음" : formatValue(point.value)}</strong></li>)}</ul></details>
  </div>;
}
