"use client";

import { ResponsivePie } from "@nivo/pie";

type Row = Record<string, string | number>;
export type Slice = { id: string; label: string; value: number; color: string };
const COLORS = ["#82cdbb", "#e8906f", "#93b6e2", "#d7b363", "#bb9bdb", "#df9ab2", "#9fb86e", "#d1a07a", "#78a9ac", "#bd9b83"];
const ageLabel = (value: string) => value.replace(/^age/, "").replace(/^(\d+)-(\d+)$/, "$1–$2세").replace(/^(\d+)\+$/, "$1세 이상");
const genderLabel = (value: string) => value === "male" ? "남성" : value === "female" ? "여성" : "사용자 지정";
const countryLabel = (value: string) => {
  try { return new Intl.DisplayNames(["ko"], { type: "region" }).of(value) || value; } catch { return value; }
};

export function AudiencePie({ title, slices, unit }: { title: string; slices: Slice[]; unit: string }) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  if (!slices.length || total <= 0) return <section><h3 className="text-sm font-semibold">{title}</h3><p className="mt-3 text-sm text-muted">제공된 데이터가 없습니다.</p></section>;
  return <section className="min-w-0 rounded-xl border border-line bg-background/40 p-4">
    <h3 className="text-sm font-semibold">{title}</h3>
    <div className="grid items-center gap-3 md:grid-cols-[minmax(180px,1fr)_minmax(180px,1fr)]">
      <div className="h-52" role="img" aria-label={`${title}: ${slices.map((slice) => `${slice.label} ${slice.value}${unit}`).join(", ")}`}>
        <ResponsivePie data={slices} margin={{ top: 12, right: 12, bottom: 12, left: 12 }} innerRadius={0.62} padAngle={1} cornerRadius={3}
          colors={(slice) => slice.data.color} enableArcLinkLabels={false} enableArcLabels={false} animate={false}
          tooltip={({ datum }) => <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg"><strong>{datum.label}</strong><p className="mt-1">{Number(datum.value).toLocaleString("ko-KR", { maximumFractionDigits: 1 })}{unit}</p></div>} />
      </div>
      <ul className="max-h-64 space-y-2 overflow-y-auto text-sm">{slices.map((slice) => <li key={slice.id} className="flex items-start justify-between gap-3"><span className="flex min-w-0 items-start gap-2"><span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: slice.color }} /><span className="break-words">{slice.label}</span></span><strong className="shrink-0 tabular-nums">{slice.value.toLocaleString("ko-KR", { maximumFractionDigits: 1 })}{unit}</strong></li>)}</ul>
    </div>
  </section>;
}
