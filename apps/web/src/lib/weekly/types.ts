import type { CaseCategory, CaseStatus, Country } from "@/lib/cases/types";

export interface WeeklyCaseRef {
  slug: string;
  title: string;
  summary: string;
  status: CaseStatus;
  category: CaseCategory;
  country: Country;
  occurredAt: string | null;
}

/** 이번 주의 사건 파일 (홈 최상단). votes는 내가 고른 뒤에만 옴 */
export interface WeeklyPick {
  id: string;
  weekStart: string;
  weekEnd: string;
  question: string;
  choices: string[];
  note: string | null;
  case: WeeklyCaseRef;
  total: number;
  myChoice: number | null;
  votes: number[] | null;
}

export interface WeeklyResponse {
  pick: WeeklyPick | null;
}

/** 관리실: 지난 주들 결과까지 */
export interface AdminWeeklyPick extends Omit<WeeklyPick, "myChoice" | "votes"> {
  votes: number[];
}
export interface AdminWeeklyResponse {
  cases: { slug: string; title: string }[];
  picks: AdminWeeklyPick[];
}

/** "12월 1일 – 12월 7일" */
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function weekRangeLabel(start: string, end: string, locale: "ko" | "en" = "ko") {
  const fmt = (iso: string) => {
    const [, m, d] = iso.split("-").map(Number);
    return locale === "en" ? `${MONTHS_EN[m - 1]} ${d}` : `${m}월 ${d}일`;
  };
  return `${fmt(start)} – ${fmt(end)}`;
}

export const percent = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
