import { cacheLife } from "next/cache";
import { API_URL } from "@/lib/cases/api";
import type { WeeklyPick, WeeklyResponse } from "./types";

export async function getCurrentWeekly(): Promise<WeeklyPick | null> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await fetch(`${API_URL}/weekly/current`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    return ((await res.json()) as WeeklyResponse).pick;
  } catch {
    return null;
  }
}
