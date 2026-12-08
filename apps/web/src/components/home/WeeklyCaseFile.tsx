import { getLocale } from "@/i18n/server";
import { getCurrentWeekly } from "@/lib/weekly/api";
import { WeeklyCaseFolder } from "./WeeklyCaseFolder";

export async function WeeklyCaseFile() {
  const pick = await getCurrentWeekly(await getLocale());
  if (!pick) return null;
  return <WeeklyCaseFolder initial={pick} />;
}
