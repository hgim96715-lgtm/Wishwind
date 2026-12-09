import { connection } from "next/server";
import { API_URL } from "@/lib/cases/api";
import type { Locale } from "@/i18n/config";
import type { WeeklyPick, WeeklyResponse } from "./types";

export async function getCurrentWeekly(locale: Locale = "ko"): Promise<WeeklyPick | null> {
  await connection();
  try {
    const res = await fetch(`${API_URL}/weekly/current${locale === "en" ? "?locale=en" : ""}`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    return ((await res.json()) as WeeklyResponse).pick;
  } catch {
    return null;
  }
}
