import { API_URL, localeQuery } from "@/lib/cases/api";
import type { Locale } from "@/i18n/config";
import { connection } from "next/server";
import { selectDailyCardStory } from "@/lib/card-story-rotation";

export type CardStory = { translated?: boolean; id: string; title: string; summary: string; body: string; sourceTitle: string; sourceUrl: string; relatedCaseSlug?: string | null; checkedOn: string; publishedAt: string; slides: { alt: string; url: string }[] };
export type AdminCardStory = Omit<CardStory, "slides" | "publishedAt"> & { slides: { alt: string; image: string }[]; isPublished: boolean; publishedAt: string | null };

export async function publishedStories(locale?: Locale): Promise<CardStory[]> {
  try {
    const response = await fetch(`${API_URL}/card-stories${localeQuery(locale)}`, { cache: "no-store" });
    return response.ok ? await response.json() as CardStory[] : [];
  } catch { return []; }
}

export async function publishedStory(id: string, locale?: Locale): Promise<CardStory | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  try {
    const response = await fetch(`${API_URL}/card-stories/${id}${localeQuery(locale)}`, { cache: "no-store" });
    return response.ok ? await response.json() as CardStory : null;
  } catch { return null; }
}

export async function featuredCardStory(locale?: Locale): Promise<CardStory | undefined> {
  const stories = await publishedStories(locale);
  await connection();
  return selectDailyCardStory(stories, Date.now());
}
