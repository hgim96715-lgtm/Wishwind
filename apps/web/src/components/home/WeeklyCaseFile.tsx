import { getCurrentWeekly } from "@/lib/weekly/api";
import { WeeklyCaseFileCard } from "./WeeklyCaseFileCard";

export async function WeeklyCaseFile() {
  const pick = await getCurrentWeekly();
  if (!pick) return null;
  return <WeeklyCaseFileCard initial={pick} />;
}
