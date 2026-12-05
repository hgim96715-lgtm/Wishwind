import type { ChangeKind } from "./types";
import type { Locale } from "@/i18n/config";

export const CHANGE_KIND_LABEL: Record<ChangeKind, string> = { LAW: "법", DAY: "기념일", SYSTEM: "제도" };
export const CHANGE_KIND_LABEL_EN: Record<ChangeKind, string> = { LAW: "Law", DAY: "Day of remembrance", SYSTEM: "Policy" };
const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** 기념일 날짜 '12-06' → '매년 12월 6일' */
export function observedLabel(observedOn: string | null, locale: Locale = "ko") {
  if (!observedOn) return null;
  const [m, d] = observedOn.split("-").map(Number);
  return locale === "en" ? `Every ${MONTHS_EN[m - 1]} ${d}` : `매년 ${m}월 ${d}일`;
}
