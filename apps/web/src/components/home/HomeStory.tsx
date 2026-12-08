import { cacheLife, cacheTag } from "next/cache";
import { getCases } from "@/lib/cases/api";
import { getAllMissing } from "@/lib/missing/api";
import { getLocale } from "@/i18n/server";
import type { Locale } from "@/i18n/config";
import { HomeStoryScene, type StoryData } from "./HomeStoryScene";

async function loadStory(locale: Locale): Promise<StoryData> {
  "use cache";
  cacheLife("hours");
  cacheTag("cases");
  const [cases, missing] = await Promise.allSettled([getCases({}, locale), getAllMissing()]);
  const items = cases.status === "fulfilled" ? cases.value.items : [];
  const short = items.filter((c) => c.title.length <= 26);
  const step = Math.max(1, Math.floor(short.length / 18));
  return {
    caseCount: cases.status === "fulfilled" ? items.length : null,
    missingCount: missing.status === "fulfilled" ? missing.value.length : null,
    names: short.filter((_, i) => i % step === 0).slice(0, 18).map((c) => c.title),
  };
}

export async function HomeStory() {
  const locale = await getLocale();
  return <HomeStoryScene data={await loadStory(locale)} />;
}
