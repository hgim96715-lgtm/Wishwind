"use client";

import { useLayoutEffect, useRef, useState } from "react";

export interface CaseTab {
  id: string;
  label: string;
  /** 탭 옆 숫자 배지. 개요처럼 개수가 의미 없는 탭은 생략 */
  count?: number;
  /** 서버 컴포넌트에서 렌더링된 패널. 클라이언트로는 결과 HTML/RSC 페이로드만 넘어옴 */
  panel: React.ReactNode;
}

/**
 * 가로 슬라이드 스텝 방식의 탭.
 * 상단 클릭 가능한 탭바 없음 — 각 패널 내 섹션 헤더 + 하단 도트/다음 버튼으로만 이동.
 */
export function CaseTabs({
  tabs,
  onTabVisit,
  tabBarStyle,
}: {
  tabs: CaseTab[];
  onTabVisit?: (tabId: string) => void;
  tabBarStyle?: React.CSSProperties;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const topRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const roRef = useRef<ResizeObserver | null>(null);

  useLayoutEffect(() => {
    roRef.current?.disconnect();
    const panel = panelRefs.current[activeIndex];
    const track = trackRef.current;
    if (!panel || !track) return;

    const sync = () => {
      track.style.height = `${panel.getBoundingClientRect().height}px`;
    };
    sync();

    const ro = new ResizeObserver(sync);
    ro.observe(panel);
    roRef.current = ro;
    return () => ro.disconnect();
  }, [activeIndex]);

  const goTo = (index: number) => {
    const next = Math.max(0, Math.min(index, tabs.length - 1));
    setActiveIndex(next);
    topRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    onTabVisit?.(tabs[next].id);
  };

  return (
    <div ref={topRef}>
      {/* 슬라이드 트랙 */}
      <div
        ref={trackRef}
        style={{
          // overflow:clip = 스크롤 없이 양방향 클리핑. ResizeObserver가 프레임마다 height를 직접 갱신
        overflow: "clip" as unknown as "hidden",
          width: "100%",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            transform: `translateX(-${activeIndex * 100}%)`,
            transition: "transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          }}
        >
          {tabs.map((tab, tabIdx) => (
            <div
              key={tab.id}
              ref={(el) => { panelRefs.current[tabIdx] = el; }}
              role="tabpanel"
              aria-label={tab.label}
              style={{ flex: "0 0 100%", minWidth: 0 }}
            >
              {/* 섹션 헤더 — 클릭 불가 */}
              <p
                style={{
                  fontFamily: "monospace",
                  fontSize: "10px",
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  color: "var(--brand-fg)",
                  textTransform: "uppercase",
                  marginTop: "1.25rem",
                  marginBottom: "0.875rem",
                  userSelect: "none",
                }}
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span style={{ marginLeft: "0.4em", opacity: 0.55 }}>{tab.count}</span>
                )}
              </p>
              {/* 패널 내용 — max-height 제한으로 카드가 과하게 길어지지 않게 */}
              <div style={{ maxHeight: "440px", overflowY: "auto", overscrollBehavior: "contain" }}>
                {tab.panel}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 하단 네비게이션 */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: "2.5rem",
          paddingTop: "1.25rem",
          borderTop: "1px solid rgba(0,0,0,0.1)",
        }}
      >
        {/* 이전 버튼 */}
        <button
          type="button"
          onClick={() => goTo(activeIndex - 1)}
          aria-label="이전 섹션"
          style={{
            visibility: activeIndex === 0 ? "hidden" : "visible",
            padding: "7px 16px",
            borderRadius: "999px",
            background: "#fff",
            border: "1px solid #d9c6a0",
            color: "#4a3f30",
            fontSize: "13px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          ‹ 이전
        </button>

        {/* 도트 */}
        <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
          {tabs.map((tab, i) => (
            <button
              key={tab.id}
              type="button"
              aria-label={tab.label}
              onClick={() => goTo(i)}
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                background: i === activeIndex ? "#4a3f30" : "#d9c6a0",
                border: "none",
                padding: 0,
                cursor: "pointer",
                transition: "all 0.2s ease",
                flexShrink: 0,
                transform: i === activeIndex ? "scale(1.25)" : "scale(1)",
              }}
            />
          ))}
        </div>

        {/* 다음 버튼 */}
        {activeIndex < tabs.length - 1 ? (
          <button
            type="button"
            onClick={() => goTo(activeIndex + 1)}
            aria-label="다음 섹션"
            style={{
              padding: "7px 16px",
              borderRadius: "999px",
              background: "#8a5a2e",
              border: "1px solid #8a5a2e",
              color: "#fff",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            다음 ›
          </button>
        ) : (
          <button
            type="button"
            onClick={() => goTo(0)}
            aria-label="처음으로"
            style={{
              padding: "7px 16px",
              borderRadius: "999px",
              background: "#fff",
              border: "1px solid #d9c6a0",
              color: "#4a3f30",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            처음으로
          </button>
        )}
      </div>
    </div>
  );
}
