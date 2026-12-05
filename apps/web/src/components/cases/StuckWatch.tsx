"use client";

import { useEffect, useRef } from "react";

/**
 * 바로 뒤에 오는 고정(sticky) 막대가 화면 맨 위에 붙었는지 알려 줌 (막대에 data-stuck을 붙임).
 * 아이폰 Safari는 상태 막대 자리에 그 위로 스크롤된 내용을 비춰 보이는데,
 * 막대가 붙어 있을 때만 위쪽을 바탕색으로 덮기 위해 씀 (붙기 전에 덮으면 위의 머리말까지 가려짐)
 */
export function StuckWatch() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const mark = ref.current;
    const bar = mark?.nextElementSibling as HTMLElement | null;
    if (!mark || !bar) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      // 표시용 빈 칸이 막대 위치보다 위로 올라갔으면 막대가 붙은 것
      const stuck = mark.getBoundingClientRect().top < bar.getBoundingClientRect().top - 1;
      if (stuck) bar.dataset.stuck = "";
      else delete bar.dataset.stuck;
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
  return <span ref={ref} aria-hidden className="block h-0" />;
}
