import type { ChangeKind } from "./types";

export const CHANGE_KIND_LABEL: Record<ChangeKind, string> = { LAW: "법", DAY: "기념일", SYSTEM: "제도" };

/** 기념일 날짜 '12-06' → '매년 12월 6일' */
export function observedLabel(observedOn: string | null) {
  if (!observedOn) return null;
  const [m, d] = observedOn.split("-").map(Number);
  return `매년 ${m}월 ${d}일`;
}
