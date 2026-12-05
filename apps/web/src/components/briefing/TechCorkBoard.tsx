"use client";

import { LinkArrow } from "@/components/common/LinkArrow";

import Link from "@/i18n/Link";
import { useState } from "react";
import { LuBrush, LuDatabase, LuDna, LuFileSearch, LuHourglass, LuSmile, LuX } from "react-icons/lu";
import type { InvestigationTech, TechIcon } from "@/lib/briefing/techniques";

const ICON: Record<TechIcon, React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>> = {
  dna: LuDna,
  hourglass: LuHourglass,
  brush: LuBrush,
  database: LuDatabase,
  search: LuFileSearch,
  smile: LuSmile,
};

const TONE: Record<string, string> = {
  DNA: "#3f8f84",
  "실종 추적": "#c46a4b",
  법의학: "#4f78a8",
  데이터베이스: "#8a6a4a",
};

/** 카드마다 살짝 다른 기울기 (index 기반) */
const ROTATIONS = [-1.8, 1.2, -0.8, 2.0, -1.4, 0.9];

/** 핀 색상 */
const PIN_COLORS = ["#c0392b", "#2980b9", "#27ae60", "#e67e22", "#8e44ad", "#c0392b"];

export function TechCorkBoard({
  techs,
  initial,
  titles,
}: {
  techs: readonly InvestigationTech[];
  initial: number;
  titles: Record<string, string>;
}) {
  const [modal, setModal] = useState<InvestigationTech | null>(null);

  return (
    <>
      {/* Cork board */}
      <div
        style={{
          borderRadius: "0.75rem",
          padding: "1.5rem 1.25rem 1.25rem",
          /* 코르크 텍스처: 여러 겹의 radial gradient로 나무결·알갱이 흉내 */
          backgroundColor: "var(--cork-bg)",
          backgroundImage: [
            "radial-gradient(ellipse 3px 2px at 12% 18%, rgba(255,220,140,0.18) 0%, transparent 100%)",
            "radial-gradient(ellipse 2px 3px at 28% 44%, rgba(140,80,20,0.22) 0%, transparent 100%)",
            "radial-gradient(ellipse 4px 2px at 44% 72%, rgba(255,200,100,0.14) 0%, transparent 100%)",
            "radial-gradient(ellipse 2px 4px at 60% 25%, rgba(140,80,20,0.18) 0%, transparent 100%)",
            "radial-gradient(ellipse 3px 2px at 76% 58%, rgba(255,220,140,0.16) 0%, transparent 100%)",
            "radial-gradient(ellipse 2px 3px at 90% 38%, rgba(140,80,20,0.20) 0%, transparent 100%)",
            "radial-gradient(ellipse 4px 2px at 35% 85%, rgba(255,200,100,0.12) 0%, transparent 100%)",
            "radial-gradient(ellipse 3px 4px at 55% 10%, rgba(140,80,20,0.15) 0%, transparent 100%)",
            /* 넓은 색조 변화로 입체감 */
            "radial-gradient(ellipse at 15% 20%, rgba(200,150,70,0.5) 0%, transparent 45%)",
            "radial-gradient(ellipse at 80% 75%, rgba(160,100,30,0.4) 0%, transparent 50%)",
            "radial-gradient(ellipse at 50% 50%, rgba(190,140,60,0.2) 0%, transparent 70%)",
          ].join(", "),
          boxShadow: [
            /* 테두리 프레임 목재 느낌 */
            "inset 0 3px 0 rgba(255,220,140,0.25)",
            "inset 0 -3px 0 rgba(80,40,0,0.3)",
            "inset 3px 0 0 rgba(255,210,120,0.15)",
            "inset -3px 0 0 rgba(80,40,0,0.2)",
            /* 안쪽 깊이 */
            "inset 0 6px 20px rgba(80,40,0,0.25)",
            "inset 0 -4px 10px rgba(80,40,0,0.15)",
            /* 외부 그림자 */
            "0 8px 32px rgba(0,0,0,0.35)",
            "0 2px 8px rgba(0,0,0,0.2)",
          ].join(", "),
          border: "3px solid var(--cork-border)",
          outline: "1px solid rgba(255,200,100,0.10)",
        }}
      >
        <div className="cork-tech-grid">
          {techs.map((tech, i) => {
            const color = TONE[tech.badge] ?? "#4f78a8";
            const Icon = ICON[tech.icon];
            const rot = ROTATIONS[i % ROTATIONS.length];

            return (
              <button
                key={tech.id}
                type="button"
                onClick={() => setModal(tech)}
                style={{
                  position: "relative",
                  textAlign: "left",
                  background: "var(--cork-card)",
                  borderRadius: "3px",
                  padding: "0.875rem 0.75rem 0.75rem",
                  boxShadow:
                    `${rot > 0 ? "3px" : "-3px"} 6px 16px rgba(0,0,0,0.42), 0 2px 4px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.7)`,
                  transform: `rotate(${rot}deg)`,
                  transition: "transform 0.18s ease, box-shadow 0.18s ease",
                  cursor: "pointer",
                  border: "none",
                  outline: "none",
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.transform = `rotate(${rot * 0.3}deg) translateY(-5px)`;
                  el.style.boxShadow = `${rot > 0 ? "5px" : "-5px"} 12px 28px rgba(0,0,0,0.52), 0 4px 8px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.7)`;
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.transform = `rotate(${rot}deg)`;
                  el.style.boxShadow = `${rot > 0 ? "3px" : "-3px"} 6px 16px rgba(0,0,0,0.42), 0 2px 4px rgba(0,0,0,0.2), inset 0  1px 0 rgba(255,255,255,0.7)`;
                }}
              >
                {/* Pushpin — 입체 돔 핀 */}
                <span
                  aria-hidden
                  style={{
                    position: "absolute",
                    top: "-9px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    width: "16px",
                    height: "16px",
                    borderRadius: "50%",
                    /* 돔 하이라이트: 왼쪽 위 흰 광택, 아래 어두운 그림자 */
                    background: `radial-gradient(circle at 35% 32%, rgba(255,255,255,0.65) 0%, ${PIN_COLORS[i % PIN_COLORS.length]} 45%, color-mix(in srgb, ${PIN_COLORS[i % PIN_COLORS.length]} 60%, black) 100%)`,
                    boxShadow: "0 3px 8px rgba(0,0,0,0.55), 0 1px 2px rgba(0,0,0,0.3), inset 0 -1px 2px rgba(0,0,0,0.25)",
                    display: "block",
                    zIndex: 1,
                  }}
                />

                {/* Badge + icon */}
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.5rem" }}>
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "1.5rem",
                      height: "1.5rem",
                      borderRadius: "4px",
                      background: `${color}22`,
                      color,
                      flexShrink: 0,
                    }}
                  >
                    <Icon aria-hidden className="size-3.5" />
                  </span>
                  <span
                    style={{
                      fontSize: "0.6rem",
                      fontWeight: 700,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      color,
                      lineHeight: 1,
                    }}
                  >
                    {tech.badge}
                  </span>
                </div>
                <p
                  style={{
                    fontWeight: 700,
                    fontSize: "0.78rem",
                    color: "var(--cork-title)",
                    lineHeight: 1.35,
                    margin: 0,
                  }}
                >
                  {tech.shortTitle}
                </p>

                {/* Short definition */}
                <p
                  style={{
                    fontSize: "0.68rem",
                    color: "var(--cork-desc)",
                    lineHeight: 1.4,
                    marginTop: "0.3rem",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {tech.definition}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Modal overlay */}
      {modal && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}
        >
          {/* Backdrop */}
          <div
            aria-hidden
            onClick={() => setModal(null)}
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(10,12,8,0.75)",
              backdropFilter: "blur(3px)",
            }}
          />

          {/* Card */}
          <div
            role="dialog"
            aria-modal
            aria-label={modal.title}
            style={{
              position: "relative",
              background: "var(--cork-card)",
              borderRadius: "0.75rem",
              padding: "1.5rem",
              maxWidth: "28rem",
              width: "100%",
              maxHeight: "80dvh",
              overflowY: "auto",
              boxShadow: "0 24px 64px rgba(0,0,0,0.5)",
            }}
          >
            <button
              type="button"
              onClick={() => setModal(null)}
              aria-label="닫기"
              style={{
                position: "absolute",
                top: "0.75rem",
                right: "0.75rem",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "0.25rem",
                color: "var(--cork-label)",
              }}
            >
              <LuX aria-hidden className="size-5" />
            </button>

            {/* Modal content */}
            {(() => {
              const color = TONE[modal.badge] ?? "#4f78a8";
              const Icon = ICON[modal.icon];
              const related = modal.caseSlugs.filter((s) => titles[s]);
              return (
                <>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "2.5rem",
                        height: "2.5rem",
                        borderRadius: "0.5rem",
                        background: `${color}22`,
                        color,
                        flexShrink: 0,
                      }}
                    >
                      <Icon aria-hidden className="size-5" />
                    </span>
                    <span
                      style={{
                        display: "inline-block",
                        borderRadius: "999px",
                        padding: "0.2rem 0.65rem",
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        background: `${color}22`,
                        color,
                      }}
                    >
                      {modal.badge}
                    </span>
                  </div>

                  <h3 style={{ marginTop: "0.75rem", fontSize: "1.1rem", fontWeight: 700, color: "var(--cork-title)", lineHeight: 1.3 }}>
                    {modal.title}
                  </h3>
                  <p style={{ marginTop: "0.75rem", fontWeight: 600, fontSize: "0.9rem", lineHeight: 1.7, color: "var(--cork-title)" }}>
                    {modal.definition}
                  </p>
                  <p style={{ marginTop: "0.5rem", fontSize: "0.85rem", lineHeight: 1.75, color: "var(--cork-desc)" }}>
                    {modal.detail}
                  </p>

                  {related.length > 0 && (
                    <div style={{ marginTop: "1rem", borderTop: "1px solid var(--cork-line)", paddingTop: "0.875rem" }}>
                      <p style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--cork-label)", marginBottom: "0.5rem" }}>
                        관련 사건
                      </p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                        {related.map((slug) => (
                          <Link
                            key={slug}
                            href={`/cases?file=${encodeURIComponent(slug)}`}
                            onClick={() => setModal(null)}
                            style={{
                              display: "inline-block",
                              borderRadius: "999px",
                              border: `1px solid ${color}66`,
                              padding: "0.2rem 0.75rem",
                              fontSize: "0.8rem",
                              fontWeight: 500,
                              color,
                              textDecoration: "none",
                            }}
                          >
                            {titles[slug]}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {modal.link && (
                    <Link
                      href={modal.link.href}
                      style={{ display: "inline-block", marginTop: "0.75rem", fontSize: "0.8rem", fontWeight: 600, color }}
                    >
                      {modal.link.label} <LinkArrow />
                    </Link>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
    </>
  );
}
