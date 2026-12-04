"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LuChevronDown } from "react-icons/lu";
import { formatCaseDate } from "@/lib/cases/labels";
import type { TimelineEvent } from "@/lib/cases/types";

type Pt = [number, number];

/** 지도 위 길: 점들을 지그재그로 놓고 부드러운 곡선으로 이음 (실제 지리 좌표가 아닌 '사건의 흐름' 길) */
function route(n: number, vertical: boolean): { pts: Pt[]; d: string; w: number; h: number } {
  const w = vertical ? 240 : 340;
  const h = vertical ? 320 : 110;
  const pts: Pt[] = Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const wobble = Math.sin(i * 2.3 + 0.7) * 0.12;
    return vertical
      ? [w * (i % 2 === 0 ? 0.28 + wobble : 0.72 + wobble), 34 + t * (h - 68)]
      : [30 + t * (w - 60), h * (i % 2 === 0 ? 0.36 + wobble : 0.66 + wobble)];
  });
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    d += vertical ? ` C ${x0} ${(y0 + y1) / 2}, ${x1} ${(y0 + y1) / 2}, ${x1} ${y1}` : ` C ${(x0 + x1) / 2} ${y0}, ${(x0 + x1) / 2} ${y1}, ${x1} ${y1}`;
  }
  return { pts, d, w, h };
}

/** 수채화 종이 지도: 읽은 사건까지 길이 그려지고, 지금 사건 자리에 핀이 찍힘 */
function RouteMap({ count, active, vertical, caption }: { count: number; active: number; vertical: boolean; caption?: string | null }) {
  const { pts, d, w, h } = useMemo(() => route(count, vertical), [count, vertical]);
  const progress = count <= 1 ? 100 : (active / (count - 1)) * 100;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="block h-full w-full" role="img" aria-label={`사건의 흐름 ${count}단계 중 ${active + 1}번째`}>
      {/* 종이와 수채 번짐 */}
      <rect x="0" y="0" width={w} height={h} rx="14" style={{ fill: "var(--surface)" }} />
      <g opacity="0.55">
        <ellipse cx={w * 0.78} cy={h * 0.22} rx={w * 0.22} ry={h * 0.13} style={{ fill: "var(--hill-mid)" }} />
        <ellipse cx={w * 0.18} cy={h * 0.72} rx={w * 0.2} ry={h * 0.16} style={{ fill: "var(--hill-back)" }} opacity="0.6" />
        <ellipse cx={w * 0.62} cy={h * 0.84} rx={w * 0.16} ry={h * 0.08} style={{ fill: "var(--sky-top)" }} />
      </g>
      {/* 등고선 */}
      <g style={{ fill: "none", stroke: "var(--line)" }} strokeWidth="1">
        <path d={`M 0 ${h * 0.3} Q ${w * 0.3} ${h * 0.2} ${w * 0.55} ${h * 0.34} T ${w} ${h * 0.28}`} />
        <path d={`M 0 ${h * 0.55} Q ${w * 0.35} ${h * 0.45} ${w * 0.6} ${h * 0.6} T ${w} ${h * 0.52}`} />
        <path d={`M 0 ${h * 0.8} Q ${w * 0.25} ${h * 0.72} ${w * 0.5} ${h * 0.84} T ${w} ${h * 0.78}`} />
      </g>
      {/* 아직 가지 않은 길 (점선) */}
      <path d={d} style={{ fill: "none", stroke: "var(--subtle)" }} strokeOpacity="0.55" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" />
      {/* 지나온 길 */}
      <path
        d={d}
        pathLength={100}
        style={{ fill: "none", stroke: "var(--brand-fg)" }}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="100"
        strokeDashoffset={100 - progress}
        className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
      />
      {pts.map(([x, y], i) => {
        const past = i < active;
        const now = i === active;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            {now && <circle r="15" opacity="0.18" className="animate-[pin-ring_1.6s_ease-out_infinite] motion-reduce:animate-none" style={{ fill: "var(--brand-fg)", transformBox: "fill-box", transformOrigin: "center" }} />}
            <circle
              r={now ? 10 : 7.5}
              style={{ fill: past || now ? "var(--brand-fg)" : "var(--surface)", stroke: past || now ? "var(--brand-fg)" : "var(--subtle)" }}
              strokeWidth="1.5"
              className="transition-all duration-300"
            />
            <text textAnchor="middle" dy="0.35em" fontSize={now ? 10 : 8.5} fontWeight="700" style={{ fill: past || now ? "var(--surface)" : "var(--muted)" }}>
              {i + 1}
            </text>
          </g>
        );
      })}
      {/* 나침반 (세로 지도에만) */}
      {vertical && <g transform={`translate(${w - 22} ${h - 22})`} opacity="0.6">
        <circle r="10" style={{ fill: "none", stroke: "var(--subtle)" }} />
        <path d="M0 -8 L2.5 0 L0 8 L-2.5 0 Z" style={{ fill: "var(--subtle)" }} />
        <text y="-12" textAnchor="middle" fontSize="7" style={{ fill: "var(--subtle)" }}>N</text>
      </g>}
      {caption && (
        <text x="14" y={h - 14} fontSize="10" style={{ fill: "var(--muted)", fontFamily: "var(--font-display)" }}>
          {caption}
        </text>
      )}
    </svg>
  );
}

/** 두 줄보다 길 때만 '더 읽기'를 보여 줌 */
function ClampedText({ text, expanded, onToggle }: { text: string; expanded: boolean; onToggle: () => void }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setOverflow(el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text]);
  return (
    <>
      <p ref={ref} className={`mt-2 text-[15px] leading-7 text-muted [overflow-wrap:anywhere] ${expanded ? "" : "line-clamp-2"}`}>{text}</p>
      {(overflow || expanded) && (
        <button type="button" onClick={onToggle} aria-expanded={expanded} className="mt-1 inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-muted hover:text-foreground">
          {expanded ? "접기" : "더 읽기"}
          <LuChevronDown aria-hidden className={`size-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
      )}
    </>
  );
}

function TimelineItem({
  event,
  index,
  state,
  expanded,
  onToggle,
  itemRef,
}: {
  event: TimelineEvent;
  index: number;
  state: "past" | "now" | "next";
  expanded: boolean;
  onToggle: () => void;
  itemRef: (el: HTMLLIElement | null) => void;
}) {
  const hasDescription = !!event.description;
  return (
    <li ref={itemRef} data-i={index} className={`relative pb-8 pl-10 transition-opacity duration-500 last:pb-0 ${state === "next" ? "opacity-55" : "opacity-100"}`}>
      <span
        aria-hidden
        className={`absolute left-0 top-0 flex size-7 items-center justify-center rounded-full border-[1.5px] text-xs font-bold transition-colors duration-300 ${
          state === "next" ? "border-subtle bg-surface text-muted" : "border-brand-fg bg-brand-fg text-surface"
        }`}
      >
        {index + 1}
      </span>
      <p className="text-xs font-semibold text-brand-fg">{formatCaseDate(event.occurredAt, event.occurredAtPrecision, "Asia/Seoul")}</p>
      <p className="mt-1 font-display text-lg font-extrabold leading-snug break-keep">{event.title}</p>
      {hasDescription && <ClampedText text={event.description!} expanded={expanded} onToggle={onToggle} />}
    </li>
  );
}

/**
 * 타임라인: 왼쪽(휴대폰은 위)에 수채화 지도가 따라오고, 스크롤해서 읽는 사건마다
 * 지도 위 길이 한 칸씩 그려지고 그 자리에 핀이 찍힘
 */
export function TimelineView({ items, location }: { items: TimelineEvent[]; location?: string | null }) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [items.length]);

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:gap-10">
      <div className="sticky z-[5] -mx-1 md:mx-0 md:self-start" style={{ top: "calc(var(--sheet-top, 0px) + 4.25rem)" }}>
        <div className="aspect-[34/11] w-full rounded-[14px] shadow-[0_10px_24px_-16px_rgb(40_30_15/0.5)] md:hidden">
          <RouteMap count={items.length} active={active} vertical={false} caption={location} />
        </div>
        <div className="hidden aspect-[3/4] rounded-[14px] shadow-[0_14px_30px_-18px_rgb(40_30_15/0.55)] md:block">
          <RouteMap count={items.length} active={active} vertical caption={location} />
        </div>
      </div>

      <ol className="pt-1">
        {items.map((e, i) => (
          <TimelineItem
            key={e.id}
            event={e}
            index={i}
            state={i < active ? "past" : i === active ? "now" : "next"}
            expanded={expanded.has(e.id)}
            onToggle={() => toggle(e.id)}
            itemRef={(el) => { refs.current[i] = el; }}
          />
        ))}
      </ol>
    </div>
  );
}
