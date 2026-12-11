"use client";

import { useSyncExternalStore } from "react";
import { useLocale } from "@/i18n/client";

const noop = () => () => {};

/** 신문 제호처럼: 바람 브리핑 이름과 오늘 날짜(한국 시간). 날짜는 화면에서만 그림 */
export function BriefingMast() {
  const en = useLocale() === "en";
  const today = useSyncExternalStore(
    noop,
    () => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: "Asia/Seoul", dateStyle: "full" }).format(new Date()),
    () => "",
  );
  return (
    <div className="pv2-mast" aria-hidden>
      <span className="pv2-mast__rule" />
      <p className="pv2-mast__name">The Wind Briefing</p>
      <p className="pv2-mast__line">
        <span>{today || " "}</span>
        <span>{en ? "Cases · Missing persons · Korea & abroad" : "국내외 사건 · 실종 소식"}</span>
      </p>
      <span className="pv2-mast__rule" />
    </div>
  );
}
