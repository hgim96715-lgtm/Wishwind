"use client";

import { useState } from "react";
import { formatCaseDate } from "@/lib/cases/labels";
import type { TimelineEvent } from "@/lib/cases/types";

function TimelineItem({
  event,
  index,
  isLast,
}: {
  event: TimelineEvent;
  index: number;
  isLast: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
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
        onClick={() => { if (hasDescription) setExpanded((v) => !v); }}
        style={{
          display: "block",
          width: "100%",
          textAlign: "left",
          background: "none",
          border: "none",
          padding: 0,
          cursor: hasDescription ? "pointer" : "default",
          outline: "none",
        }}
        aria-expanded={hasDescription ? expanded : undefined}
      >
        {/* 날짜 */}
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

        {/* 제목 + 확장 화살표 */}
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
          {hasDescription && (
            <span
              aria-hidden
              style={{
                flexShrink: 0,
                fontSize: "10px",
                color: "var(--subtle)",
                marginTop: "4px",
                transform: expanded ? "rotate(90deg)" : "rotate(0deg)",
                transition: "transform 0.2s ease",
                display: "inline-block",
              }}
            >
              ▶
            </span>
          )}
        </p>
      </button>

      {/* 확장되는 설명 */}
      {hasDescription && (
        <div
          style={{
            overflow: "hidden",
            maxHeight: expanded ? "400px" : "0px",
            transition: "max-height 0.3s ease",
          }}
        >
          <p
            style={{
              fontSize: "0.8125rem",
              color: "var(--muted)",
              marginTop: "0.375rem",
              lineHeight: 1.65,
              paddingBottom: "0.25rem",
            }}
          >
            {event.description}
          </p>
        </div>
      )}
    </li>
  );
}

export function TimelineView({ items }: { items: TimelineEvent[] }) {
  return (
    <div
      style={{
        background: "var(--surface)",
        borderRadius: "0.875rem",
        padding: "1.5rem 1.25rem 1.5rem 1.75rem",
        border: "1px solid var(--line)",
      }}
    >
      <ol style={{ position: "relative", paddingLeft: "1.75rem" }}>
        {/* 세로 선 */}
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
            index={i}
            isLast={i === items.length - 1}
          />
        ))}
      </ol>
    </div>
  );
}
