"use client";

import { useEffect, useRef } from "react";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * 바람의 길: 히어로 바람개비에서 시작한 가는 곡선이, 스크롤한 만큼 그려지며
 * 바라몽 가이드 → OUR WISH → 둘러보기 → 서랍 → 영상 → 이야기 → 도움까지 하나로 이음 (data-trail 표시가 붙은 곳을 지나감)
 */
export function WindTrail() {
  const svg = useRef<SVGSVGElement>(null);
  const path = useRef<SVGPathElement>(null);
  const ghost = useRef<SVGPathElement>(null);
  useEffect(() => {
    const el = svg.current, p = path.current, g = ghost.current;
    const host = el?.parentElement;
    if (!el || !p || !g || !host) return;
    let len = 1, raf = 0;
    const build = () => {
      const box = host.getBoundingClientRect();
      // 사파리는 viewBox 비율로 svg 높이를 잡아 문서가 계속 길어졌음 → 높이는 바탕 상자 높이로만, svg는 CSS로 100% 고정
      const w = box.width, h = box.height;
      el.setAttribute("viewBox", `0 0 ${w} ${h}`);
      const start = host.querySelector<HTMLElement>("[data-trail-start]");
      const anchors = [...host.querySelectorAll<HTMLElement>("[data-trail]")];
      const pts: [number, number][] = [];
      if (start) { const r = start.getBoundingClientRect(); pts.push([r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]); }
      anchors.forEach((a, i) => {
        const r = a.getBoundingClientRect();
        // 좌우를 번갈아 흔들리며 내려감 (글자 위를 지나지 않게 가장자리 가까이)
        const side = i % 2 === 0 ? 0.08 : 0.92;
        pts.push([w * side, r.top - box.top + Math.min(40, r.height / 2)]);
      });
      if (pts.length < 2) return;
      // 끝: '도움이 필요할 때' 카드 위 가운데로 내려앉아 작은 소용돌이로 맺음 (없으면 마지막 표시 아래 가운데)
      const end = host.querySelector<HTMLElement>("[data-trail-end]");
      if (end) { const r = end.getBoundingClientRect(); pts.push([r.left - box.left + r.width * 0.5, r.top - box.top - 18]); }
      else pts.push([w * 0.5, Math.min(h - 8, pts[pts.length - 1][1] + 260)]);
      let d = `M${pts[0][0]},${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        const my = (y1 - y0) * 0.55;
        d += ` C${x0},${y0 + my} ${x1},${y1 - my} ${x1},${y1}`;
      }
      d += ` c 30 10 46 -14 30 -28 c -12 -10 -28 0 -18 12`;
      p.setAttribute("d", d); g.setAttribute("d", d);
      len = p.getTotalLength();
      p.style.strokeDasharray = `${len}`;
      draw();
    };
    const draw = () => {
      raf = 0;
      if (reduced()) { p.style.strokeDashoffset = "0"; return; }
      const r = host.getBoundingClientRect();
      // 화면 위에서 70% 지점까지 내려온 만큼 그려짐
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8;
      const progress = atEnd ? 1 : Math.max(0, Math.min(1, (window.innerHeight * 0.85 - r.top) / r.height));
      p.style.strokeDashoffset = `${len * (1 - progress)}`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(draw); };
    build();
    const ro = new ResizeObserver(() => build());
    ro.observe(host);
    window.addEventListener("scroll", onScroll, { passive: true });
    const t = window.setTimeout(build, 1200); // 글꼴·그림이 늦게 자리 잡은 뒤 한 번 더
    return () => { ro.disconnect(); window.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); clearTimeout(t); };
  }, []);
  return (
    <svg ref={svg} className="hv2-trail" aria-hidden preserveAspectRatio="none">
      <path ref={ghost} className="hv2-trail__ghost" />
      <path ref={path} />
    </svg>
  );
}

/** 화면에 들어오면 data-in을 붙여 부드럽게 떠오르게 함 (.hv2-reveal) */
export function RevealOnView() {
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>(".hv2-reveal:not([data-in])")];
    if (reduced()) { els.forEach((e) => e.setAttribute("data-in", "")); return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.setAttribute("data-in", ""); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -10% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  return null;
}

/** 인스타·페이스북(utm_source=ig, facebook)으로 새로 들어온 방문자는 영상으로 다룬 사건 자리로 바로 내려감. 직접 스크롤하면 멈춤 */
export function IgJump() {
  useEffect(() => {
    const from = new URLSearchParams(location.search).get("utm_source");
    if (from !== "ig" && from !== "facebook") return;
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (nav && nav.type !== "navigate") return;
    let touched = false;
    const stop = () => { touched = true; };
    const opts = { passive: true, once: true } as const;
    window.addEventListener("wheel", stop, opts);
    window.addEventListener("touchstart", stop, opts);
    window.addEventListener("keydown", stop, { once: true });
    const go = () => {
      const el = document.getElementById("hv2-reels");
      if (touched || !el) return;
      if (Math.abs(el.getBoundingClientRect().top - 72) > 3) el.scrollIntoView({ block: "start" });
    };
    go();
    const timer = window.setInterval(go, 200);
    const end = window.setTimeout(() => clearInterval(timer), 4000);
    return () => {
      clearInterval(timer);
      clearTimeout(end);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", stop);
    };
  }, []);
  return null;
}
