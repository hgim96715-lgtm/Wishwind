import { dailyGardenOrder, gardenDay } from "./daily-garden";
import { groupByGarden, GARDEN_PATHS } from "./garden-paths";
import type { MissingSummary } from "./types";

/** 두 화면이 같은 날짜와 공개 후보를 사용한다. */
export function todayMissing(people: MissingSummary[], day = gardenDay()): MissingSummary[] {
  const groups = groupByGarden(people.filter(p => p.briefingExcluded === false && !!p.thumbUrl), day * 86_400_000);
  const ordered = GARDEN_PATHS.map(({ key }) => dailyGardenOrder(groups[key], day, 28));
  const picks: MissingSummary[] = [];
  for (let k = 0; picks.length < 8 && k < 32; k++) {
    const lane = ordered[(day + k) % ordered.length];
    if (!lane.length) continue;
    const person = lane[(day * 7 + k) % lane.length];
    if (!picks.some(p => p.id === person.id)) picks.push(person);
  }
  return picks;
}
