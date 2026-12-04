"use client";

import { useEffect, useRef, useState } from "react";
import { LuArrowRight } from "react-icons/lu";

export interface CaseTab {
  id: string;
  label: string;
  /** 탭 옆 숫자. 개요처럼 개수가 의미 없는 탭은 생략 */
  count?: number;
  /** 서버 컴포넌트에서 렌더링된 패널 */
  panel: React.ReactNode;
}

/**
 * 사건 파일의 장(章) 나눔.
 * 위에는 이름이 다 보이는 장 목록(스크롤해도 따라옴), 아래에는 '다음 장' 버튼.
 * 서류철 전체가 한 번에 스크롤되고, 안쪽에 따로 스크롤되는 칸은 없음
 */
export function CaseTabs({ tabs, onTabVisit }: { tabs: CaseTab[]; onTabVisit?: (tabId: string) => void }) {
  const [active, setActive] = useState(0);
  const topRef = useRef<HTMLDivElement>(null);

  // 주소 끝의 #탭id(예: 홈 '이번 주의 사건 파일'에서 온 #questions)로 그 장을 바로 엶
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const index = tabs.findIndex((t) => t.id === id);
    if (index > 0) setActive(index);
    // 처음 열 때만 확인함
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goTo = (index: number, scroll = true) => {
    const next = Math.max(0, Math.min(index, tabs.length - 1));
    setActive(next);
    onTabVisit?.(tabs[next].id);
    if (scroll) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      topRef.current?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
  };

  const next = tabs[active + 1];

  return (
    <div ref={topRef} className="scroll-mt-[var(--sheet-top,0px)]">
      <div
        className="sticky z-10 -mx-5 border-b border-line bg-background/90 px-5 backdrop-blur-md sm:-mx-10 sm:px-10"
        style={{ top: "var(--sheet-top, 0px)" }}
      >
        <div role="tablist" aria-label="사건 파일 목차" className="flex gap-1 overflow-x-auto py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map((tab, i) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`case-tab-${tab.id}`}
              aria-selected={i === active}
              aria-controls={`case-panel-${tab.id}`}
              onClick={() => goTo(i, false)}
              className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm transition-colors ${
                i === active ? "bg-foreground font-semibold text-background" : "text-muted hover:bg-surface hover:text-foreground"
              }`}
            >
              {tab.label}
              {tab.count !== undefined && <span className="text-xs tabular-nums opacity-60">{tab.count}</span>}
            </button>
          ))}
        </div>
      </div>

      {tabs.map((tab, i) => (
        <div
          key={tab.id}
          id={`case-panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`case-tab-${tab.id}`}
          hidden={i !== active}
          className="pt-7"
        >
          <h2 className="mb-5 font-display text-xl font-extrabold">{tab.label}</h2>
          {tab.panel}
        </div>
      ))}

      {next ? (
        <button
          type="button"
          onClick={() => goTo(active + 1)}
          className="group mt-12 flex w-full items-center justify-between gap-4 rounded-2xl bg-surface px-5 py-4 text-left transition-colors hover:bg-foreground hover:text-background"
        >
          <span>
            <span className="block text-xs opacity-60">다음 장</span>
            <span className="mt-0.5 block text-lg font-bold">{next.label}</span>
          </span>
          <LuArrowRight aria-hidden className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />
        </button>
      ) : (
        tabs.length > 1 && (
          <button
            type="button"
            onClick={() => goTo(0)}
            className="mt-12 inline-flex min-h-10 items-center rounded-full bg-surface px-4 text-sm font-medium text-muted hover:text-foreground"
          >
            처음 장으로
          </button>
        )
      )}
    </div>
  );
}
