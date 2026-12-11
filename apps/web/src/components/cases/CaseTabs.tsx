"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/i18n/client";

export interface CaseTab {
  id: string;
  label: string;
  /** 장 이름 옆 숫자. 개요처럼 개수가 의미 없는 장은 생략 */
  count?: number;
  /** 서버 컴포넌트에서 렌더링된 내용 */
  panel: React.ReactNode;
}

/**
 * 사건 파일을 한 편의 이야기처럼 이어 읽게 함.
 * 모든 장을 위에서 아래로 펼쳐 두고, 위에 붙은 목차가 지금 읽는 장을 따라 표시함.
 * 목차를 누르면 그 장으로 스크롤함 (탭처럼 내용을 숨기지 않음)
 */
export function CaseTabs({ tabs, onTabVisit }: { tabs: CaseTab[]; onTabVisit?: (tabId: string) => void }) {
  const { t } = useT();
  const [active, setActive] = useState(0);
  const sections = useRef<(HTMLElement | null)[]>([]);
  const nav = useRef<HTMLDivElement>(null);
  // 목차를 눌러 이동하는 동안에는 스크롤 위치로 장을 다시 고르지 않음.
  // (마지막 장들은 짧아서 화면 위까지 올라가지 못하므로, 그대로 두면 앞 장이 다시 켜져 엉뚱한 곳이 표시됨)
  const jumping = useRef<number | null>(null);

  // 화면 위쪽 1/3 지점을 지나는 장을 '지금 읽는 장'으로 봄
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        if (jumping.current !== null) return;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const i = sections.current.indexOf(e.target as HTMLElement);
          if (i >= 0) {
            setActive(i);
            onTabVisit?.(tabs[i].id);
          }
        }
      },
      { rootMargin: "-30% 0px -65% 0px" },
    );
    sections.current.forEach((el) => el && io.observe(el));
    // 사용자가 직접 스크롤을 시작하면 다시 읽는 위치를 따라감
    const release = () => { jumping.current = null; };
    const opts = { passive: true } as const;
    window.addEventListener("wheel", release, opts);
    window.addEventListener("touchstart", release, opts);
    window.addEventListener("keydown", release);
    return () => {
      io.disconnect();
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchstart", release);
      window.removeEventListener("keydown", release);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabs.length]);

  // 주소 끝의 #장id(예: 홈 '이번 주의 사건 파일'에서 온 #questions)면 그 장으로 바로 내려감
  useEffect(() => {
    const id = window.location.hash.slice(1);
    const i = tabs.findIndex((t) => t.id === id);
    if (i > 0) sections.current[i]?.scrollIntoView({ block: "start" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 지금 장의 목차 버튼이 가로로 가려지지 않게 맞춤
  useEffect(() => {
    const n = nav.current;
    const b = n?.querySelector<HTMLElement>(`[data-i="${active}"]`);
    if (!n || !b || n.scrollWidth <= n.clientWidth) return;
    const left = b.offsetLeft - n.offsetLeft;
    if (left < n.scrollLeft || left + b.offsetWidth > n.scrollLeft + n.clientWidth) n.scrollTo({ left: left - 16, behavior: "smooth" });
  }, [active]);

  const goTo = (i: number) => {
    const el = sections.current[i];
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    jumping.current = i;
    setActive(i);
    onTabVisit?.(tabs[i].id);
    el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    // 가는 도중 위 장의 사진·지도가 늦게 그려져 높이가 바뀌면 자리가 어긋나므로, 다 간 뒤 한 번 더 정확히 맞춤
    window.setTimeout(() => { if (jumping.current === i) el.scrollIntoView({ block: "start" }); }, reduce ? 0 : 700);
  };

  return (
    <div>
      <div className="sticky z-10 -mx-5 touch-manipulation border-b border-line bg-background px-5 sm:-mx-10 sm:px-10" style={{ top: "var(--sheet-top, 0px)" }}>
        {/* 휴대폰(390px 등)에서는 장 수만큼 칸을 똑같이 나눠 모든 장이 한 줄에 보이게 함 (가로 스크롤로 숨지 않게).
            넓은 화면은 기존처럼 알약 버튼을 한 줄로 */}
        <nav
          ref={nav}
          aria-label={t.cases.toc}
          className="grid gap-1 py-2 sm:flex sm:overflow-x-auto sm:py-3 sm:[scrollbar-width:none] sm:[&::-webkit-scrollbar]:hidden"
          style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
        >
          {tabs.map((tab, i) => (
            <button
              key={tab.id}
              type="button"
              data-i={i}
              aria-current={i === active ? "true" : undefined}
              onClick={() => goTo(i)}
              className={`flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1 text-center text-[0.75rem] leading-tight whitespace-nowrap transition-colors sm:inline-flex sm:min-h-9 sm:shrink-0 sm:flex-row sm:gap-1.5 sm:whitespace-nowrap sm:rounded-full sm:px-3.5 sm:py-0 sm:text-sm ${
                i === active ? "bg-foreground font-semibold text-background" : "text-muted hover:bg-surface hover:text-foreground"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && <span className="text-[0.6875rem] tabular-nums opacity-60 sm:text-xs">{tab.count}</span>}
            </button>
          ))}
        </nav>
        {/* 읽은 만큼 차오르는 줄 */}
        <span aria-hidden className="absolute bottom-[-1px] left-0 h-[2px] bg-brand-fg transition-[width] duration-500 ease-out" style={{ width: `${((active + 1) / tabs.length) * 100}%` }} />
      </div>

      {tabs.map((tab, i) => (
        <section
          key={tab.id}
          id={`case-${tab.id}`}
          ref={(el) => { sections.current[i] = el; }}
          aria-labelledby={`case-${tab.id}-title`}
          className={`scroll-mt-[calc(var(--sheet-top,0px)+3.75rem)] ${i === 0 ? "pt-8" : "mt-14 border-t border-line pt-12"}`}
        >
          <p className="text-xs font-semibold text-brand-fg">{t.cases.chapter(i + 1)}</p>
          <h2 id={`case-${tab.id}-title`} className="mb-6 mt-1 font-display text-2xl font-extrabold">{tab.label}</h2>
          {tab.panel}
        </section>
      ))}
    </div>
  );
}
