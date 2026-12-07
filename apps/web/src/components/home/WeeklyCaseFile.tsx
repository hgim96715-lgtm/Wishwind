import { getLocale } from "@/i18n/server";
import { getCurrentWeekly } from "@/lib/weekly/api";
import { WeeklyCaseFileCard } from "./WeeklyCaseFileCard";

export async function WeeklyCaseFile() {
  if ((await getLocale()) === "en") return null;
  const pick = await getCurrentWeekly();
  if (!pick) return null;
  return <WeeklyCaseFileCard initial={pick} />;
}
