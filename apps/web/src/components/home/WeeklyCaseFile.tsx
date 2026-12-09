import { getLocale } from "@/i18n/server";
import { getCurrentWeekly } from "@/lib/weekly/api";
import { WeeklyCaseLive } from "./WeeklyCaseLive";

export async function WeeklyCaseFile() {
  const pick = await getCurrentWeekly(await getLocale());
  return <WeeklyCaseLive initial={pick} />;
}
