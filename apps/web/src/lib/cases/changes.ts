import { cacheLife } from "next/cache";
import { API_URL, localeQuery } from "./api";
import type { Locale } from "@/i18n/config";
import type { CaseChange, CaseChangeWithCase } from "./types";

export { CHANGE_KIND_LABEL, observedLabel } from "./change-labels";
import { CHANGE_KIND_LABEL, observedLabel } from "./change-labels";

/** '1996년 · 제도' 같은 짧은 설명줄 */
export function changeMeta(c: CaseChange) {
  return [c.year ? `${c.year}년` : null, CHANGE_KIND_LABEL[c.kind], observedLabel(c.observedOn)].filter(Boolean).join(" · ");
}

/** 공개 사건의 '바뀐 것' 전체. API가 꺼져 있으면 빈 목록 (홈·모아 보기가 깨지지 않게) */
// 새로 가져온 '바뀐 것'이 몇 분 안에 보이도록 사건 페이지와 같은 주기로 다시 받음
export async function getChanges(locale?: Locale): Promise<CaseChangeWithCase[]> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await fetch(`${API_URL}/cases/changes${localeQuery(locale)}`);
    if (!res.ok) return [];
    return ((await res.json()) as { items: CaseChangeWithCase[] }).items;
  } catch {
    return [];
  }
}

/** 오늘(한국 시간)의 '알고 계셨나요?': 오늘이 기념일이면 그것, 아니면 날마다 하나씩 돌아가며 */
export function pickToday(items: CaseChangeWithCase[], now = new Date()) {
  if (items.length === 0) return null;
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const mmdd = kst.toISOString().slice(5, 10);
  const today = items.find((c) => c.kind === "DAY" && c.observedOn === mmdd);
  if (today) return { item: today, isToday: true };
  const dayNumber = Math.floor(kst.getTime() / 86_400_000);
  return { item: items[dayNumber % items.length], isToday: false };
}

/** 오늘의 '알고 계셨나요?' 한 건. 날짜를 쓰므로 캐시 안에서 고름 (몇 분마다 다시 고름) */
export async function getTodayChange() {
  "use cache";
  cacheLife("minutes");
  return pickToday(await getChanges(), new Date());
}

/** 오늘(한국 시간)이 기념일이면 그 한 건, 아니면 null. 캐시 안에서 골라 첫 화면과 함께 나가게 함 (몇 분마다 다시 고름) */
export async function getTodayMemorial(locale?: Locale) {
  "use cache";
  cacheLife("minutes");
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const mmdd = kst.toISOString().slice(5, 10);
  const items = await getChanges(locale);
  return items.find((c) => c.kind === "DAY" && c.observedOn === mmdd) ?? null;
}
