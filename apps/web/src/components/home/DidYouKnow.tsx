

import { HomeFailureReporter } from "@/components/home/HomeConnectionNotice";
import { connection } from "next/server";
import { API_URL, localeQuery } from "@/lib/cases/api";
import { getLocale } from "@/i18n/server";
import { pickToday, CHANGE_KIND_LABEL } from "@/lib/cases/changes";
import { CHANGE_KIND_LABEL_EN } from "@/lib/cases/change-labels";
import { selectDailyCardStory } from "@/lib/card-story-rotation";
import type { CardStory } from "@/lib/card-stories";
import type { CaseChangeWithCase } from "@/lib/cases/types";
import { HomeStories } from "@/components/home/HomeStories";
import { HomeStoryPlaceholder } from "@/components/home/HomeStoryPlaceholder";

/**
 * 홈 대표 카드: 기념일이 있는 날은 오늘의 기념일, 없는 날은 날짜 기준 공개 사건 순환
 */
export async function DidYouKnow() {
  const locale = await getLocale();
  const [changes, stories] = await Promise.allSettled([
    fetch(`${API_URL}/cases/changes${localeQuery(locale)}`, { cache: "no-store" }).then(async (res) => { if (!res.ok) throw new Error("changes unavailable"); return ((await res.json()) as { items: CaseChangeWithCase[] }).items; }),
    fetch(`${API_URL}/card-stories${localeQuery(locale)}`, { cache: "no-store" }).then(async (res) => { if (!res.ok) throw new Error("stories unavailable"); return await res.json() as CardStory[]; }),
  ]);
  await connection();
  const item = changes.status === "fulfilled" ? pickToday(changes.value)?.item : undefined;
  // The featured story rotates by the current day.
  // eslint-disable-next-line react-hooks/purity
  const story = stories.status === "fulfilled" ? selectDailyCardStory(stories.value, Date.now()) : undefined;
  // eslint-disable-next-line react-hooks/purity
  const storyAge = story?.publishedAt ? Date.now() - Date.parse(story.publishedAt) : NaN;
  const isNewStory = Number.isFinite(storyAge) && storyAge >= 0 && storyAge < 7 * 24 * 60 * 60 * 1000;
  const failed = changes.status === "rejected" || stories.status === "rejected";

  return (
    <>
      <HomeFailureReporter id="stories" failed={failed} />
      {!story && !item ? (
        <HomeStoryPlaceholder />
      ) : (
        <HomeStories
          en={locale === "en"}
          story={story}
          isNewStory={isNewStory}
          change={item && {
            kindLabel: locale === "en" ? CHANGE_KIND_LABEL_EN[item.kind] : item.kind === "DAY" ? "기억하는 날" : CHANGE_KIND_LABEL[item.kind],
            year: item.year,
            name: item.name,
            description: item.description,
            sourceUrl: item.sourceUrl,
            sourceTitle: item.sourceTitle,
            caseSlug: item.case.slug,
            caseTitle: item.case.title,
          }}
        />
      )}
    </>
  );
}
