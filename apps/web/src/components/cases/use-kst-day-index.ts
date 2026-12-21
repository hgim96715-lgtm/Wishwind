import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const today = () => Math.floor((Date.now() + 9 * 3_600_000) / 86_400_000);

/** 한국 날짜 기준 일 번호. 서버·첫 렌더에서는 null이라 prerender 때 시각 값이 굳지 않음 */
export function useKstDayIndex(): number | null {
  return useSyncExternalStore(subscribe, today, () => null);
}
