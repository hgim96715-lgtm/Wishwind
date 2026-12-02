"use client";

import { useState } from "react";
import { LuChevronDown } from "react-icons/lu";
import { formatCaseDate } from "@/lib/cases/labels";
import type { TimelineEvent } from "@/lib/cases/types";

function TimelineItem({
  event,
  isLast,
  expanded,
  onToggle,
}: {
  event: TimelineEvent;
  isLast: boolean;
  expanded: boolean;
  onToggle: () => void;
}) {
  const hasDescription = !!event.description;

  return (
    <li
      style={{
        position: "relative",
        paddingBottom: isLast ? 0 : "1.5rem",
      }}
    >
      {/* 도트 — 세로선 중심에 정렬 (선: left 0.3125rem, width 2px → center 6px; dot: width 10px → left=1px=0.0625rem → li 기준 -(1.75rem-0.0625rem)=-1.6875rem) */}
      <span
        aria-hidden
        style={{
          position: "absolute",
          left: "-1.6875rem",
          top: "0.3125rem",
          width: "0.625rem",
          height: "0.625rem",
          borderRadius: "50%",
          background: "#c46a4b",
          boxShadow: "0 0 7px #c46a4baa",
          display: "block",
          transition: "box-shadow 0.2s",
        }}
      />

      <button
        type="button"
        onClick={() => { if (hasDescription) onToggle(); }}
        style={{
          display: "block",
          width: "100%",
          textAlign: "left",
          background: "none",
          border: "none",
          padding: 0,
          cursor: hasDescription ? "pointer" : "default",
        }}
        aria-expanded={hasDescription ? expanded : undefined}
      >
        <p
          style={{
            fontFamily: "monospace",
            fontSize: "0.6875rem",
            fontWeight: 700,
            color: "var(--brand-fg)",
            letterSpacing: "0.04em",
            lineHeight: 1.4,
          }}
        >
          {formatCaseDate(event.occurredAt, event.occurredAtPrecision, "Asia/Seoul")}
        </p>
        <p
          style={{
            fontWeight: 700,
            fontSize: "0.9375rem",
            color: "var(--foreground)",
            marginTop: "0.2rem",
            lineHeight: 1.45,
            display: "flex",
            alignItems: "flex-start",
            gap: "0.4rem",
          }}
        >
          <span style={{ flex: 1 }}>{event.title}</span>
          {hasDescription && <LuChevronDown aria-hidden size={16} style={{ flexShrink: 0, marginTop: 3, color: "var(--subtle)", transform: expanded ? "rotate(180deg)" : undefined, transition: "transform .2s" }} />}
        </p>
      {hasDescription && <p style={{ marginTop: "0.4rem", fontSize: "0.75rem", fontWeight: 600, color: "var(--brand-fg)" }}>{expanded ? "설명 접기" : "설명 보기"}</p>}
      </button>
      {hasDescription && expanded && <p style={{ fontSize: "0.875rem", color: "var(--muted)", marginTop: "0.5rem", lineHeight: 1.75, overflowWrap: "anywhere" }}>{event.description}</p>}
    </li>
  );
}

export function TimelineView({ items }: { items: TimelineEvent[] }) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const expandable = items.filter((event) => event.description);
  const allOpen = expandable.length > 0 && expandable.every((event) => expanded.has(event.id));
  const toggle = (id: string) => setExpanded((previous) => {
    const next = new Set(previous);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  return (
    <div
      style={{
        background: "var(--surface)",
        borderRadius: "0.875rem",
        padding: "1.5rem 1.25rem 1.5rem 1.75rem",
        border: "1px solid var(--line)",
      }}
    >
      {expandable.length > 0 && <div className="mb-5 flex flex-wrap items-center justify-between gap-2"><p className="text-xs leading-5 text-muted">날짜를 누르면 당시 상황을 자세히 볼 수 있습니다.</p><button type="button" onClick={() => setExpanded(allOpen ? new Set() : new Set(expandable.map((event) => event.id)))} className="min-h-10 rounded-lg border border-line px-3 text-xs font-semibold text-foreground hover:border-brand-fg">{allOpen ? "설명 모두 접기" : "설명 모두 펼치기"}</button></div>}
      <ol style={{ position: "relative", paddingLeft: "1.75rem" }}>
        <div
          aria-hidden
          style={{
            position: "absolute",
            left: "0.3125rem",
            top: "0.5rem",
            bottom: "0.5rem",
            width: "2px",
            background:
              "linear-gradient(to bottom, var(--brand-fg) 0%, color-mix(in srgb, var(--brand-fg) 40%, transparent) 70%, transparent 100%)",
            borderRadius: "1px",
          }}
        />

        {items.map((e, i) => (
          <TimelineItem
            key={e.id}
            event={e}
            isLast={i === items.length - 1}
            expanded={expanded.has(e.id)}
            onToggle={() => toggle(e.id)}
          />
        ))}
      </ol>
    </div>
  );
}
