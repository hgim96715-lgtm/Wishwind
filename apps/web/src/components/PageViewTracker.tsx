"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

/**
 * 페이지를 옮길 때마다 조회 1건을 보냄. 쿠키를 쓰지 않고, 관리실(/admin)은 세지 않음.
 * sendBeacon은 페이지를 떠나는 중에도 전송이 보장되고 화면 렌더링을 막지 않음
 */
export function PageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const file = pathname === "/cases" ? searchParams.get("file") : null;
  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    if (navigator.webdriver) return;
    const source = new URLSearchParams(window.location.search).get("utm_source") ?? undefined;
    // 사건 기록실은 ?file=슬러그로 파일을 열기 때문에 통계에는 동일한 사건 상세 경로로 기록함.
    const path = file && /^[a-zA-Z0-9_-]{1,200}$/.test(file) ? `/cases/${file}` : pathname;
    const nav = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
    const fetchSite = nav?.serverTiming?.find((t) => t.name === "nav")?.description || undefined;
    const navType = nav?.type;
    const body = JSON.stringify({ path, referrer: document.referrer || undefined, source, lang: navigator.language || undefined, fetchSite, navType });
    const send = () => {
      const blob = new Blob([body], { type: "application/json" });
      if (!navigator.sendBeacon?.("/api/pageview", blob)) {
        void fetch("/api/pageview", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } });
      }
    };
    if (document.visibilityState === "visible") return send();
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", onVisible);
      send();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [pathname, file]);

  useEffect(() => {
    if (!pathname || navigator.webdriver) return;
    const path = file && /^[a-zA-Z0-9_-]{1,200}$/.test(file) ? `/cases/${file}` : pathname;
    if (!/^(\/en)?\/cases\/[^/]+$/.test(path)) return;
    const done = new Set<string>();
    const report = (event: "dwell30" | "scroll90") => {
      if (done.has(event)) return;
      done.add(event);
      const blob = new Blob([JSON.stringify({ path, event })], { type: "application/json" });
      navigator.sendBeacon?.("/api/pageview", blob);
    };
    let seconds = 0;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (++seconds >= 30) {
        window.clearInterval(timer);
        report("dwell30");
      }
    }, 1000);
    const onScroll = (e: Event) => {
      const t = e.target;
      const el = t instanceof Element ? t : document.documentElement;
      const reached = el.scrollTop + el.clientHeight;
      if (el.scrollHeight > el.clientHeight + 200 && reached / el.scrollHeight >= 0.9) report("scroll90");
    };
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [pathname, file]);
  return null;
}
