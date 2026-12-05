"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 바로 뒤에 오는 고정(sticky) 막대가 화면 맨 위에 붙었는지 알려 줌 (막대에 data-stuck을 붙임).
 * 아이폰 Safari는 상태 막대 자리에 그 위로 스크롤된 내용을 비춰 보이는데,
 * 막대가 붙어 있을 때만 위쪽을 바탕색으로 덮기 위해 씀 (붙기 전에 덮으면 위의 머리말까지 가려짐)
 */
export function StuckWatch() {
  const ref = useRef<HTMLSpanElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const mark = ref.current;
    // 막대는 처음(붙기 전)에 한 번 찾아 둠. 붙은 동안에는 아래의 fixed 판이 사이에 끼어들기 때문
    const bar = mark?.parentElement?.querySelector<HTMLElement>(":scope > [data-sheet-bar]") ?? null;
    if (!mark || !bar) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      // 표시용 빈 칸이 막대 위치보다 위로 올라갔으면 막대가 붙은 것
      const stuck = mark.getBoundingClientRect().top < bar.getBoundingClientRect().top - 1;
      if (stuck) bar.dataset.stuck = "";
      else delete bar.dataset.stuck;
      setStuck(stuck);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(check); };
    check();
    // 서류철 안쪽 스크롤도 잡도록 capture로 들음
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <>
      <span ref={ref} aria-hidden className="block h-0" />
      {/* 아이폰 Safari(iOS 26)는 화면 맨 위에 붙은 position: fixed 요소의 바탕색으로 상태 막대 자리를 칠함.
          sticky 막대는 이 규칙에 들지 않아서, 막대가 붙어 있는 동안 막대 바로 밑에 같은 색의 fixed 판을 깔아 둠 (막대에 가려 보이지 않음) */}
      {stuck && <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[29] h-[3.75rem] bg-background sm:hidden" />}
    </>
  );
}
