"use client";

import { useEffect, useRef, useState } from "react";
import { LuChevronDown, LuMapPin } from "react-icons/lu";
import { formatCaseDate } from "@/lib/cases/labels";
import type { TimelineEvent } from "@/lib/cases/types";
import { useLocale } from "@/i18n/client";

/**
 * 바람개비 시계: 사건의 흐름을 길 대신 바람개비로 보여 줌.
 * 둘레의 눈금이 사건 하나씩이고, 읽은 사건까지 눈금에 불이 들어옴. 다음 사건으로 넘어갈 때마다
 * 바람이 한 번 불어 바람개비가 한 바퀴 돌고, 옆 종이에 그 사건의 해·날짜·장소가 새로 적힘
 */
function WindDial({ count, active, year, dateLabel, caption, compact }: { count: number; active: number; year?: string | null; dateLabel?: string; caption?: string | null; compact: boolean }) {
  const en = useLocale() === "en";
  const ticks = Math.max(count, 1);
  const rot = active * (360 + 360 / Math.max(ticks, 4));
  return (
    <div className={`wd ${compact ? "wd--row" : "wd--col"}`} role="img" aria-label={en ? `Case timeline, step ${active + 1} of ${count}` : `사건의 흐름 ${count}단계 중 ${active + 1}번째`}>
      <span aria-hidden className="wd__tape" />
      <svg viewBox="-70 -70 140 140" className="wd__svg" aria-hidden>
        <circle r="62" className="wd__ring" />
        {Array.from({ length: ticks }, (_, i) => {
          const ang = (i / ticks) * Math.PI * 2 - Math.PI / 2;
          const x = Math.round(Math.cos(ang) * 62 * 100) / 100, y = Math.round(Math.sin(ang) * 62 * 100) / 100;
          const state = i < active ? "past" : i === active ? "now" : "next";
          return <circle key={i} cx={x} cy={y} r={state === "now" ? 5.5 : 3.2} className={`wd__tick wd__tick--${state}`} />;
        })}
        <line x1="0" y1="8" x2="0" y2="70" className="wd__stick" />
        <g className="wd__pin" style={{ transform: `rotate(${rot}deg)` }}>
          {[0, 90, 180, 270].map((r, i) => <path key={r} transform={`rotate(${r})`} d="M0 0 L0 -46 Q30 -43 33 -13 Z" className={i % 2 ? "wd__blade2" : "wd__blade"} />)}
          <circle r="4.5" className="wd__cap" />
        </g>
      </svg>
      <div className="wd__text">
        <span key={`y${active}`} className="wd__year">{year ?? "—"}</span>
        <span key={`d${active}`} className="wd__date">{dateLabel}</span>
        {caption && <span className="wd__place"><LuMapPin aria-hidden />{caption}</span>}
        <span className="wd__step"><b>{String(active + 1).padStart(2, "0")}</b> / {String(count).padStart(2, "0")}</span>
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
 * 타임라인: 왼쪽(휴대폰은 위)에 바람개비 시계가 따라오고, 스크롤해서 읽는 사건마다
 * 바람개비가 한 바퀴 돌며 눈금에 불이 하나씩 켜짐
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

  const at = items[active]?.occurredAt;
  const year = at ? new Intl.DateTimeFormat("en", { timeZone: "Asia/Seoul", year: "numeric" }).format(new Date(at)) : null;
  const dateLabel = items[active] ? formatCaseDate(items[active].occurredAt, items[active].occurredAtPrecision, "Asia/Seoul", locale) : undefined;
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:gap-10">
      <div className="sticky z-[5] -mx-1 md:mx-0 md:self-start" style={{ top: "calc(var(--sheet-top, 0px) + 4.25rem)" }}>
        <div className="md:hidden"><WindDial compact count={items.length} active={active} year={year} caption={location} dateLabel={dateLabel} /></div>
        <div className="hidden md:block"><WindDial compact={false} count={items.length} active={active} year={year} caption={location} dateLabel={dateLabel} /></div>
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
