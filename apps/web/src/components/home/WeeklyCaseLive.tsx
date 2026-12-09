"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/i18n/client";
import type { WeeklyPick, WeeklyResponse } from "@/lib/weekly/types";
import { WeeklyCaseFolder } from "./WeeklyCaseFolder";

/** 열린 홈도 삭제·변경을 반영한다. 조회 실패와 '이번 주 기록 없음'은 구분한다. */
export function WeeklyCaseLive({ initial }: { initial: WeeklyPick | null }) {
  const locale = useLocale();
  const [pick, setPick] = useState(initial);
  useEffect(() => {
    let active = true;
    let running = false;
    const controller = new AbortController();
    const refresh = async () => {
      if (running || document.hidden) return;
      running = true;
      try {
        const res = await fetch(`/api/weekly/current${locale === "en" ? "?locale=en" : ""}`, { cache: "no-store", signal: controller.signal });
        if (!res.ok) return;
        const data = await res.json() as WeeklyResponse;
        if (active && data && (data.pick === null || (typeof data.pick?.id === "string" && !!data.pick.case))) setPick(data.pick);
      } catch { /* 서버에 닿지 않으면 기존 화면을 유지한다. */ }
      finally { running = false; }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { active = false; controller.abort(); window.clearInterval(timer); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, [locale]);
  return pick ? <WeeklyCaseFolder key={pick.id} initial={pick} /> : null;
}
