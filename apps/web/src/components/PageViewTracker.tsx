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
    // 자동화 도구로 띄운 브라우저(데이터센터 봇 등)는 세지 않음. 이런 방문이 '직접·출처 없음 · 홈 한 페이지'로 쌓였음
    if (navigator.webdriver) return;
    const source = new URLSearchParams(window.location.search).get("utm_source") ?? undefined;
    // 사건방은 ?file=슬러그로 파일을 열기 때문에 통계에는 동일한 사건 상세 경로로 기록함.
    const path = file && /^[a-zA-Z0-9_-]{1,200}$/.test(file) ? `/cases/${file}` : pathname;
    // 출처가 없을 때 어떻게 열렸는지 구분: 새로고침·뒤로 가기인지, 주소 입력·앱 링크(none)인지, 출처를 숨긴 다른 사이트 링크(cross-site)인지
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
    // 미리 띄워 둔 페이지(사전 렌더링, 링크 미리보기, 열자마자 숨은 탭)는 사람이 실제로 볼 때 셈
    if (document.visibilityState === "visible") return send();
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", onVisible);
      send();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [pathname, file]);
  return null;
}
