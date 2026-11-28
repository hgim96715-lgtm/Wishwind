"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { MotionConfig } from "motion/react";
import {
  COUNTRY_ORDER,
  caseRoomCountry,
  caseStamp,
  formatCaseDate,
} from "@/lib/cases/labels";
import type { CaseListItem, Country } from "@/lib/cases/types";

const DRAWER_META: Partial<Record<Country, { flag: string; name: string }>> = {
  KR: { flag: "🇰🇷", name: "한국" },
  US: { flag: "🇺🇸", name: "미국" },
  JP: { flag: "🇯🇵", name: "일본" },
  GB: { flag: "🇬🇧", name: "영국" },
  OTHER: { flag: "🌐", name: "기타" },
};

function groupByCountry(items: CaseListItem[]) {
  const map = new Map<Country, CaseListItem[]>();
  for (const item of items) {
    const c = caseRoomCountry(item.country);
    const arr = map.get(c) ?? [];
    arr.push(item);
    map.set(c, arr);
  }
  return [...map.entries()].sort(
    ([a], [b]) => COUNTRY_ORDER.indexOf(a) - COUNTRY_ORDER.indexOf(b),
  );
}

export function CabinetView({ items }: { items: CaseListItem[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const groups = groupByCountry(items);

  const openFile = (slug: string) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("file", slug);
    router.push(`/cases?${next.toString()}`, { scroll: false });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        style={{
          borderRadius: "0.875rem",
          overflow: "hidden",
          border: "2px solid #0e100c",
          boxShadow:
            "0 12px 48px rgb(0 0 0 / 0.5), inset 0 1px 0 rgb(255 255 255 / 0.04)",
        }}
      >
        <div style={{ background: "#1e2018" }}>
          {groups.map(([country, cases], idx) => {
            const meta = DRAWER_META[country] ?? { flag: "🌐", name: country };

            return (
              <div
                key={country}
                style={idx > 0 ? { borderTop: "2px solid #0e100c" } : undefined}
              >
                {/* 국가 레이블 헤더 — 항상 표시, 클릭 없음 */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.5rem 1.25rem",
                    background: "linear-gradient(to bottom, #c8bc98 0%, #a89870 100%)",
                    boxShadow:
                      "inset 0 1px 0 rgb(255 255 255 / 0.22), 0 2px 0 #0e100c",
                  }}
                >
                  {/* 당김 손잡이 */}
                  <span
                    aria-hidden
                    style={{
                      display: "block",
                      flexShrink: 0,
                      width: "2.5rem",
                      height: "0.875rem",
                      borderRadius: "3px",
                      background:
                        "linear-gradient(to bottom, #2c2c26 0%, #1a1a16 100%)",
                      border: "1px solid #0a0a08",
                      boxShadow:
                        "0 2px 6px rgb(0 0 0 / 0.65), inset 0 1px 0 rgb(255 255 255 / 0.07)",
                    }}
                  />
                  <span style={{ fontSize: "1.0em" }}>{meta.flag}</span>
                  <span
                    style={{
                      fontWeight: 700,
                      fontSize: "0.8125rem",
                      letterSpacing: "0.06em",
                      color: "#1a1c0e",
                      textShadow: "0 1px 0 rgb(255 255 255 / 0.1)",
                    }}
                  >
                    {meta.name}
                  </span>
                  <span
                    style={{
                      marginLeft: "auto",
                      fontFamily: "monospace",
                      fontSize: "0.6rem",
                      letterSpacing: "0.08em",
                      color: "rgb(26 28 14 / 0.5)",
                    }}
                  >
                    · {cases.length} FILES
                  </span>
                </div>

                {/* 파일 탭 — 항상 펼쳐진 상태 */}
                <div
                  style={{
                    background: "#1c1713",
                    paddingBottom: "0.875rem",
                    boxShadow: "inset 0 8px 20px rgb(0 0 0 / 0.55)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-end",
                      overflowX: "auto",
                      overflowY: "visible",
                      WebkitOverflowScrolling: "touch",
                      padding: "16px 10px 10px 20px",
                      scrollbarWidth: "none",
                    }}
                  >
                    {cases.map((item, i) => (
                      <FileTab
                        key={item.id}
                        item={item}
                        index={i}
                        onOpen={() => openFile(item.slug)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionConfig>
  );
}

/** 파일 탭 색조 미세 변주 */
const KRAFT_TONES: { bg: string; border: string }[] = [
  { bg: "linear-gradient(160deg, #cdbfa0, #b8a888)", border: "#8a7556" },
  { bg: "linear-gradient(160deg, #c8ba9a, #b4a484)", border: "#866f50" },
  { bg: "linear-gradient(160deg, #d2c4a8, #bfae90)", border: "#8c7a5a" },
];

/** 살짝 다른 기울기 — 파일 더미 느낌 */
const FAN_ROTS = [1.2, -0.6, 0.9, -1.4, 0.5, -1.1, 1.6, -0.4];

function FileTab({
  item,
  index,
  onOpen,
}: {
  item: CaseListItem;
  index: number;
  onOpen: () => void;
}) {
  const stamp = caseStamp(item);
  const tone = KRAFT_TONES[index % KRAFT_TONES.length];
  const rot = FAN_ROTS[index % FAN_ROTS.length];
  const [hovered, setHovered] = useState(false);
  const [tapped, setTapped] = useState(false);

  const handleClick = () => {
    if (tapped) return;
    setTapped(true);
    setTimeout(() => {
      onOpen();
      setTimeout(() => setTapped(false), 280);
    }, 160);
  };

  const year = formatCaseDate(item.occurredAt, "YEAR").replace(/[^0-9]/g, "");

  // 괄호 부제목 분리: "제목 (부제)" → mainTitle + subTitle
  const titleMatch = item.title.match(/^(.*?)\s*\((.+)\)\s*$/);
  const mainTitle = titleMatch ? titleMatch[1].trim() : item.title;
  const subTitle = titleMatch ? titleMatch[2] : null;

  return (
    <button
      type="button"
      aria-label={`${item.title} 파일 열기`}
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative",
        flexShrink: 0,
        marginLeft: index === 0 ? 0 : "-16px",
        zIndex: hovered ? 999 : index + 1,
        width: "80px",
        height: "220px",
        background: tone.bg,
        border: `1px solid ${tone.border}`,
        borderRadius: "3px 3px 8px 8px",
        boxShadow: hovered
          ? "0 10px 24px rgba(0,0,0,0.6), 0 2px 8px rgba(0,0,0,0.3)"
          : "2px 0 6px rgba(0,0,0,0.3)",
        transform: tapped
          ? "translateY(4px) scale(0.97)"
          : hovered
            ? "translateY(-2px) scale(1.04)"
            : `rotate(${rot * 0.25}deg)`,
        transition: tapped
          ? "transform 0.16s ease"
          : "transform 0.2s ease, box-shadow 0.2s ease",
        cursor: "pointer",
        userSelect: "none",
        outline: "none",
      }}
    >
      {/* 상단 노치 — 반원 컷아웃 */}
      <span
        aria-hidden
        style={{
          position: "absolute",
          top: "-7px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "16px",
          height: "8px",
          borderRadius: "0 0 8px 8px",
          background: "#1c1713",
          display: "block",
          boxShadow: "inset 0 2px 3px rgba(0,0,0,0.5)",
        }}
      />

      {/* 연도 — 절대 위치로 겹침 방지 */}
      {year && (
        <div
          style={{
            position: "absolute",
            top: "10px",
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: "monospace",
            fontSize: "9px",
            color: "#7a6a55",
            letterSpacing: "0.06em",
          }}
        >
          {year}
        </div>
      )}

      {/* 제목 — 세로쓰기 (괄호 부제 제외) */}
      <div
        style={{
          position: "absolute",
          top: "26px",
          bottom: subTitle ? "42px" : "36px",
          left: 0,
          right: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        <span
          style={{
            writingMode: "vertical-rl",
            textOrientation: "upright",
            fontWeight: 800,
            fontSize: "12px",
            color: "#2a2117",
            letterSpacing: "0.02em",
            lineHeight: 1.1,
          }}
        >
          {mainTitle}
        </span>
      </div>

      {/* 부제목 — 가로쓰기 작은 텍스트 */}
      {subTitle && (
        <div
          style={{
            position: "absolute",
            bottom: "24px",
            left: "4px",
            right: "4px",
            textAlign: "center",
            fontSize: "7.5px",
            color: "#6a5c47",
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
          }}
        >
          {subTitle}
        </div>
      )}

      {/* 상태 도장 */}
      <span
        style={{
          position: "absolute",
          bottom: "10px",
          left: "50%",
          transform: "translateX(-50%) rotate(-6deg)",
          fontFamily: "monospace",
          fontSize: "7px",
          fontWeight: 700,
          color: stamp.color,
          whiteSpace: "nowrap",
          padding: "1px 4px",
          border: `1px solid ${stamp.color}66`,
          borderRadius: "2px",
        }}
      >
        {stamp.label}
      </span>
    </button>
  );
}
