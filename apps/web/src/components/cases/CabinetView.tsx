"use client";

import { useLocale } from "@/i18n/client";
import { localizePath } from "@/i18n/config";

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
  const locale = useLocale();
  const searchParams = useSearchParams();
  const groups = groupByCountry(items);

  const openFile = (slug: string) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("file", slug);
    router.push(localizePath(`/cases?${next.toString()}`, locale), { scroll: false });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        style={{
          borderRadius: "0.875rem",
          overflow: "hidden",
          border: "1px solid var(--line)",
          boxShadow:
            "0 8px 32px rgb(0 0 0 / 0.15), inset 0 1px 0 rgb(255 255 255 / 0.04)",
        }}
      >
        <div style={{ background: "var(--cabinet-body)" }}>
          {groups.map(([country, cases], idx) => {
            const meta = DRAWER_META[country] ?? { flag: "🌐", name: country };

            return (
              <div
                key={country}
                style={idx > 0 ? { borderTop: "1px solid var(--line)" } : undefined}
              >
                {/* 국가 레이블 헤더 — 항상 표시, 클릭 없음 */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.5rem 1.25rem",
                    background: "var(--cabinet-drawer)",
                    borderBottom: "1px solid var(--line)",
                  }}
                >
                  <span
                    aria-hidden
                    style={{
                      display: "block",
                      flexShrink: 0,
                      width: "2.5rem",
                      height: "0.875rem",
                      borderRadius: "3px",
                      background: "var(--cabinet-handle)",
                      border: "1px solid var(--line)",
                      boxShadow:
                        "0 2px 6px var(--cabinet-handle-shadow), inset 0 1px 0 rgb(255 255 255 / 0.07)",
                    }}
                  />
                  <span style={{ fontSize: "1.0em" }}>{meta.flag}</span>
                  <span
                    style={{
                      fontWeight: 700,
                      fontSize: "0.8125rem",
                      letterSpacing: "0.06em",
                      color: "var(--foreground)",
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
                      color: "var(--subtle)",
                    }}
                  >
                    · {cases.length} FILES
                  </span>
                </div>

                {/* 파일 탭 — 항상 펼쳐진 상태 */}
                <div
                  style={{
                    background: "var(--cabinet-slot)",
                    paddingBottom: "0.875rem",
                    boxShadow: "inset 0 3px 8px rgb(0 0 0 / 0.10)",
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
  const rawTitle = titleMatch ? titleMatch[1].trim() : item.title;
  // 최대 2열(≈16자) 초과 시 클린 절삭 — overflow:hidden이 렌더 클리핑 담당
  const mainTitle = rawTitle.length > 16 ? rawTitle.slice(0, 16) : rawTitle;
  const subTitle = titleMatch ? titleMatch[2] : null;

  return (
    <button
      type="button"
      aria-label={useLocale() === "en" ? `Open the ${item.title} file` : `${item.title} 파일 열기`}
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
      {/* 상단 노치 — 돔 반원으로 슬롯 색 맞춤 (위가 둥글고 아래가 평평해야 구멍처럼 보임) */}
      <span
        aria-hidden
        style={{
          position: "absolute",
          top: "-8px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "16px",
          height: "8px",
          borderRadius: "8px 8px 0 0",
          background: "var(--cabinet-slot)",
          display: "block",
          boxShadow: "inset 0 2px 5px rgba(0,0,0,0.18)",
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

      {/* 제목 — 세로쓰기 (괄호 부제 제외, 최대 2열) */}
      <div
        style={{
          position: "absolute",
          top: "26px",
          bottom: subTitle ? "42px" : "36px",
          left: 0,
          right: 0,
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        <span
          style={{
            writingMode: "vertical-rl",
            textOrientation: "upright",
            fontWeight: 700,
            fontSize: "13px",
            color: "#2a2117",
            letterSpacing: "-0.04em",
            lineHeight: 1.2,
            wordBreak: "keep-all",
            wordSpacing: "-0.35em",
            textAlign: "start",
            maxWidth: "32px",
            overflow: "hidden",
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
      <span
        style={{
          position: "absolute",
          bottom: "10px",
          left: "50%",
          transform: "translateX(-50%) rotate(-6deg)",
          fontFamily: "monospace",
          fontSize: "11px",
          fontWeight: 700,
          color: stamp.color,
          whiteSpace: "nowrap",
          padding: "1px 4px",
          border: `1.5px solid ${stamp.color}99`,
          borderRadius: "2px",
        }}
      >
        {stamp.label}
      </span>
    </button>
  );
}
