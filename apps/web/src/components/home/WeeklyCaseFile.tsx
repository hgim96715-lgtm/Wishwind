import { getLocale } from "@/i18n/server";
import { getCurrentWeekly } from "@/lib/weekly/api";
import { WeeklyCaseFileCard } from "./WeeklyCaseFileCard";

export async function WeeklyCaseFile() {
  const pick = await getCurrentWeekly(await getLocale());
  if (!pick) return null;
  return <WeeklyCaseFileCard initial={pick} />;
}
