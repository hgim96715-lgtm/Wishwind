"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LuChevronDown, LuMapPin } from "react-icons/lu";
import { formatCaseDate } from "@/lib/cases/labels";
import type { TimelineEvent } from "@/lib/cases/types";
import { useLocale } from "@/i18n/client";

type Pt = [number, number];

/** 지도 위 길: 점들을 지그재그로 놓고 부드러운 곡선으로 이음 (실제 지리 좌표가 아닌 '사건의 흐름' 길) */
function route(n: number, vertical: boolean): { pts: Pt[]; d: string; w: number; h: number } {
  const w = vertical ? 240 : 340;
  const h = vertical ? 320 : 130;
  // 글자(지역·날짜)가 깔리는 아랫줄과 압정 머리가 들어갈 윗줄을 비워 두고 그 사이에 길을 놓음
  // 사건이 많으면 위아래 흔들림을 줄여 점들이 서로·글자와 겹치지 않게 함
  const swing = n > 6 ? 9 : 22;
  const pts: Pt[] = Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const wobble = Math.sin(i * 2.3 + 0.7) * 0.12;
    return vertical
      ? [w * (i % 2 === 0 ? 0.28 + wobble : 0.72 + wobble), 44 + t * (h - 110)]
      : [26 + t * (w - 52), 64 + (i % 2 === 0 ? -swing : swing) + wobble * 20];
  });
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    d += vertical ? ` C ${x0} ${(y0 + y1) / 2}, ${x1} ${(y0 + y1) / 2}, ${x1} ${y1}` : ` C ${(x0 + x1) / 2} ${y0}, ${(x0 + x1) / 2} ${y1}, ${x1} ${y1}`;
  }
  return { pts, d, w, h };
}

/** 압정으로 꽂은 종이 지도: 읽은 사건까지 길이 이어지고, 지금 읽는 사건 자리에 압정이 꽂힘 */
function RouteMap({ count, active, vertical, caption, dateLabel }: { count: number; active: number; vertical: boolean; caption?: string | null; dateLabel?: string }) {
  const { pts, d, w, h } = useMemo(() => route(count, vertical), [count, vertical]);
  const en = useLocale() === "en";
  const progress = count <= 1 ? 100 : (active / (count - 1)) * 100;
  return (
    <div
      className="relative h-full w-full rounded-md border border-line bg-paper"
      style={{ backgroundImage: "radial-gradient(var(--dots) 1.2px, transparent 1.2px)", backgroundSize: "14px 14px" }}
    >
      <span aria-hidden className="absolute -top-2 left-1/2 z-10 h-4 w-14 -translate-x-1/2 rotate-[-2deg] bg-[#e3cf8f]/80" />
      <svg viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 h-full w-full" role="img" aria-label={en ? `Case timeline, step ${active + 1} of ${count}` : `사건의 흐름 ${count}단계 중 ${active + 1}번째`} preserveAspectRatio="xMidYMid meet">
        {/* 가야 할 길 (점선) */}
        <path d={d} style={{ fill: "none", stroke: "var(--ink-faint)" }} strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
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
              {now ? (
                <>
                  <ellipse rx="9" ry="3.5" cy="1" opacity="0.25" style={{ fill: "var(--foreground)" }} />
                  <path d="M 0 0 C -3 -6, -11 -10, -11 -18 A 11 11 0 1 1 11 -18 C 11 -10, 3 -6, 0 0 Z" style={{ fill: "var(--brand-fg)" }} />
                  <circle cy="-18" r="7" style={{ fill: "var(--paper)" }} />
                  <text y="-18" textAnchor="middle" dy="0.35em" fontSize="9.5" fontWeight="800" style={{ fill: "var(--brand-fg)" }}>{i + 1}</text>
                </>
              ) : (
                <>
                  <circle r="7" style={{ fill: past ? "var(--brand-fg)" : "var(--paper)", stroke: past ? "var(--brand-fg)" : "var(--ink-faint)" }} strokeWidth="1.5" strokeDasharray={past ? undefined : "2 2.5"} />
                  <text textAnchor="middle" dy="0.35em" fontSize="8" fontWeight="700" style={{ fill: past ? "var(--paper)" : "var(--muted)" }}>{i + 1}</text>
                </>
              )}
            </g>
          );
        })}
      </svg>
      {/* 글자는 SVG 밖(HTML)에 둠: 지도가 줄어도 글자가 같이 작아지거나 늘어나지 않게 */}
      <div className="pointer-events-none absolute inset-x-3 bottom-2 flex items-end justify-between gap-2">
        {caption ? (
          <span className="flex min-w-0 items-center gap-1 font-display text-[0.8125rem] font-bold leading-tight text-foreground">
            <LuMapPin aria-hidden className="size-3.5 shrink-0 text-brand-fg" />
            <span className="truncate">{caption}</span>
          </span>
        ) : <span />}
        <span className="shrink-0 text-[0.6875rem] font-semibold tabular-nums text-muted">{dateLabel ? `${dateLabel} · ` : ""}{active + 1}/{count}</span>
      </div>
    </div>
  );
}

/** 두 줄보다 길 때만 '더 읽기'를 보여 줌 */
function ClampedText({ text, expanded, onToggle }: { text: string; expanded: boolean; onToggle: () => void }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const en = useLocale() === "en";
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
      <p ref={ref} className={`mt-2 text-[0.9375rem] leading-7 text-muted [overflow-wrap:anywhere] ${expanded ? "" : "line-clamp-2"}`}>{text}</p>
      {(overflow || expanded) && (
        <button type="button" onClick={onToggle} aria-expanded={expanded} className="mt-1 inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-muted hover:text-foreground">
          {expanded ? (en ? "Less" : "접기") : (en ? "Read more" : "더 읽기")}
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
  const locale = useLocale();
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
      <p className="text-xs font-semibold text-brand-fg">{formatCaseDate(event.occurredAt, event.occurredAtPrecision, "Asia/Seoul", locale)}</p>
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
  const locale = useLocale();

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

  const dateLabel = items[active] ? formatCaseDate(items[active].occurredAt, items[active].occurredAtPrecision, "Asia/Seoul", locale) : undefined;
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:gap-10">
      <div className="sticky z-[5] -mx-1 md:mx-0 md:self-start" style={{ top: "calc(var(--sheet-top, 0px) + 4.25rem)" }}>
        <div className="aspect-[34/13] w-full shadow-[0_10px_24px_-16px_rgb(40_30_15/0.5)] md:hidden">
          <RouteMap count={items.length} active={active} vertical={false} caption={location} dateLabel={dateLabel} />
        </div>
        <div className="hidden aspect-[3/4] shadow-[0_14px_30px_-18px_rgb(40_30_15/0.55)] md:block">
          <RouteMap count={items.length} active={active} vertical caption={location} dateLabel={dateLabel} />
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
