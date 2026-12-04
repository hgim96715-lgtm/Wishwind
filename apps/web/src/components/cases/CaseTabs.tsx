"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LuArrowLeft, LuArrowRight } from "react-icons/lu";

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
 * - 모바일(<640px): 페이지 스크롤, 하단 nav sticky, 좌우 스와이프로 이동
 * - 데스크톱(≥640px): 카드 내부 스크롤(.cases-tab-track-outer), 하단 nav 고정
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const roRef = useRef<ResizeObserver | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    const isDesktop = window.matchMedia("(min-width: 640px)").matches;
    const isCaseFileScreen = Boolean(topRef.current?.closest(".case-file-screen, .case-direct-screen"));
    if (isDesktop || isCaseFileScreen) {
      roRef.current?.disconnect();
      if (trackRef.current) trackRef.current.style.height = "";
      return;
    }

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

  // 주소 끝의 #탭id(예: 홈 '이번 주의 사건 파일'에서 온 #questions)로 그 탭을 바로 엶
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const index = tabs.findIndex((t) => t.id === id);
    if (index > 0) setActiveIndex(index);
    // 처음 열 때만 확인함
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goTo = (index: number) => {
    const next = Math.max(0, Math.min(index, tabs.length - 1));
    setActiveIndex(next);
    // 모바일: 페이지 맨 위로
    if (!topRef.current?.closest(".case-file-screen, .case-direct-screen")) {
      topRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    }
    // 데스크톱: 콘텐츠 div 맨 위로
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    onTabVisit?.(tabs[next].id);
  };

  return (
    <div ref={topRef} className="cases-tab-wrap">
      {/* 슬라이드 트랙 외부(데스크톱에서 overflow-y:auto) */}
      <div
        ref={scrollRef}
        className="cases-tab-track-outer"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchStartRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          if (!touchStartRef.current) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touchStartRef.current.x;
          const dy = t.clientY - touchStartRef.current.y;
          touchStartRef.current = null;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) goTo(activeIndex + 1);
            else goTo(activeIndex - 1);
          }
        }}
      >
        {/* 슬라이드 트랙 내부(모바일: ResizeObserver가 height 직접 제어) */}
        <div
          ref={trackRef}
          style={{
            overflow: "clip" as unknown as "hidden",
            width: "100%",
            transition: "height 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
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
                aria-hidden={tabIdx !== activeIndex}
                inert={tabIdx !== activeIndex}
                style={{ flex: "0 0 100%", minWidth: 0, height: tabIdx === activeIndex ? "auto" : 0, overflow: tabIdx === activeIndex ? "visible" : "hidden", paddingBottom: tabIdx === activeIndex ? "1.5rem" : 0 }}
              >
                <p
                  style={{
                    fontFamily: "monospace",
                    fontSize: "13px",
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
                <div className="cases-panel-content">
                  {tab.panel}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div
        className="cases-tab-nav"
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
          alignItems: "center",
          gap: "8px",
          marginTop: "2.5rem",
          paddingTop: "1.25rem",
          borderTop: "1px solid var(--line)",
        }}
      >
        <button
          type="button"
          onClick={() => goTo(activeIndex - 1)}
          aria-label="이전 섹션"
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap"
          style={{
            visibility: activeIndex === 0 ? "hidden" : "visible",
            justifySelf: "start",
            minHeight: "44px",
            padding: "7px 12px",
            borderRadius: "999px",
            background: "var(--surface)",
            border: "1px solid var(--line)",
            color: "var(--foreground)",
            fontSize: "13px",
            fontWeight: 600,
            cursor: "pointer",
            touchAction: "manipulation",
          }}
        >
          <LuArrowLeft aria-hidden className="size-3.5 shrink-0" />
          이전
        </button>

        {/* 도트로 진행 위치 표시 */}
        <div style={{ display: "flex", alignItems: "center", gap: "4px", flexShrink: 0 }}>
          {tabs.map((tab, i) => (
            <button
              key={tab.id}
              type="button"
              aria-label={tab.label}
              aria-current={i === activeIndex ? "step" : undefined}
              onClick={() => goTo(i)}
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                background: i === activeIndex ? "var(--foreground)" : "var(--line)",
                border: "none",
                padding: 0,
                cursor: "pointer",
                transition: "all 0.2s ease",
                flexShrink: 0,
                transform: i === activeIndex ? "scale(1.25)" : "scale(1)",
              }}
            />
          ))}
          <span className="sr-only" aria-live="polite">{tabs.length}개 중 {activeIndex + 1}번째</span>
        </div>
        {activeIndex < tabs.length - 1 ? (
          <button
            type="button"
            onClick={() => goTo(activeIndex + 1)}
            aria-label={`다음: ${tabs[activeIndex + 1].label}`}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap"
            style={{
              justifySelf: "end",
              minHeight: "44px",
              padding: "7px 14px",
              borderRadius: "999px",
              background: "var(--brand-fg)",
              border: "1px solid var(--brand-fg)",
              color: "#fff",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
              touchAction: "manipulation",
            }}
          >
            다음
            <LuArrowRight aria-hidden className="size-3.5 shrink-0" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => goTo(0)}
            aria-label="처음으로"
            style={{
              justifySelf: "end",
              minHeight: "44px",
              padding: "7px 16px",
              borderRadius: "999px",
              background: "var(--surface)",
              border: "1px solid var(--line)",
              color: "var(--foreground)",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              touchAction: "manipulation",
            }}
          >
            처음으로
          </button>
        )}
      </div>
    </div>
  );
}
