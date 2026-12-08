import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/metadata";
import Link from "@/i18n/Link";
import { Suspense } from "react";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { getChanges } from "@/lib/cases/changes";
import { ChangesExplorer } from "./ChangesExplorer";
import { StoryFan } from "@/components/home/HomeStories";
import { SceneBanner } from "@/components/scene/SceneBanner";
import { HashScroll } from "@/components/common/HashScroll";
import type { CardStory } from "@/lib/card-stories";

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getT();
  return pageMeta(locale, "/changes", { title: t.rooms.changes.metaTitle, description: t.rooms.changes.meta });
}

export default async function ChangesPage({ searchParams }: { searchParams: Promise<{ case?: string; change?: string }> }) {
  const { t, locale } = await getT();
  const en = locale === "en";
  return (
    <div className="home-scene flex flex-1 flex-col">
      <main className="relative mx-auto w-full max-w-5xl flex-1 px-6 pb-20">
        <MobileSiteHeader overlay />
        <HashScroll />
        <SceneBanner
          title={t.rooms.changes.title}
          description={t.rooms.changes.description}
          character="changes"
        >
          <nav aria-label={en ? "Story type" : "이야기 종류"} className="mt-6 flex flex-wrap gap-2 text-sm font-semibold">
            <a href="#card-stories" className="inline-flex min-h-10 items-center rounded-full bg-foreground px-4 text-background">{t.rooms.changes.cardStories}</a>
            <a href="#case-changes" className="inline-flex min-h-10 items-center rounded-full bg-surface/80 px-4 backdrop-blur hover:bg-surface">{t.rooms.changes.caseChanges}</a>
          </nav>
        </SceneBanner>
        <Suspense fallback={null}><CardSection en={en} /></Suspense>
        <section id="case-changes" className="mt-24 scroll-mt-20" aria-labelledby="case-changes-title">
          <h2 id="case-changes-title" className="font-display text-2xl font-extrabold md:text-3xl">{t.rooms.changes.caseChanges}</h2>
          <p className="mt-1.5 text-sm text-muted">{en ? "Laws, policies and annual days of remembrance that came out of cases." : "사건을 계기로 생긴 법과 제도, 매년 기억하는 날을 모았습니다."}</p>
          <Suspense fallback={<p className="mt-10 text-sm text-subtle">{en ? "Loading…" : "불러오는 중입니다…"}</p>}>
            <ChangeList searchParams={searchParams} en={en} />
          </Suspense>
        </section>
      </main>
    </div>
  );
}

/** 카드뉴스 한 묶음: 앞 장 세 장을 겹쳐 두고 마우스를 올리면 펼쳐짐 */
function StoryTile({ story, en }: { story: CardStory; en: boolean }) {
  return (
    <Link href={`/changes/cards/${story.id}`} className="group flex h-full flex-col rounded-3xl bg-surface p-5 outline-none transition-transform duration-300 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-foreground motion-reduce:transition-none sm:p-6">
      <div className="flex justify-center py-4">
        <StoryFan story={story} className="relative ml-10 aspect-[4/5] w-40 sm:w-44" />
      </div>
      <p className="mt-4 text-xs font-semibold text-jade-ink">{en ? `${story.slides.length}-card story` : `카드뉴스 ${story.slides.length}장`}</p>
      <h3 className="mt-1.5 font-display text-xl font-extrabold leading-snug break-keep group-hover:text-brand-fg">{story.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{story.summary}</p>
    </Link>
  );
}

async function CardSection({ en }: { en: boolean }) {
  const { publishedStories } = await import("@/lib/card-stories");
  const stories = await publishedStories(en ? "en" : undefined);
  return (
    <section id="card-stories" className="mt-4 scroll-mt-20" aria-labelledby="card-stories-title">
      <h2 id="card-stories-title" className="font-display text-2xl font-extrabold md:text-3xl">{en ? "Baramong's card stories" : "바라몽의 카드뉴스"}</h2>
      <p className="mt-1.5 text-sm text-muted">{en ? "Useful things to know, one card at a time." : "알아두면 도움이 되는 이야기를 한 장씩 넘겨 보세요."}</p>
      {stories.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-surface px-6 py-10 text-center text-sm text-muted">{en ? "No card stories yet." : "아직 공개된 카드뉴스가 없습니다."}</p>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stories.map((story) => <li key={story.id}><StoryTile story={story} en={en} /></li>)}
        </ul>
      )}
    </section>
  );
}

async function ChangeList({ searchParams, en }: { searchParams: Promise<{ case?: string; change?: string }>; en: boolean }) {
  const params = await searchParams;
  const caseSlug = params.case;
  const items = await getChanges(en ? "en" : undefined);
  if (items.length === 0) {
    return <p className="mt-10 text-sm text-subtle">{en ? "Nothing here yet. We'll fill it in soon." : "아직 정리된 내용이 없습니다. 곧 채워 넣겠습니다."}</p>;
  }
  const { publishedStories } = await import("@/lib/card-stories");
  const relatedStories = caseSlug ? (await publishedStories(en ? "en" : undefined)).filter((story) => story.relatedCaseSlug === caseSlug) : [];
  return <><ChangesExplorer items={items} initialCaseSlug={caseSlug} focusId={params.change} />{relatedStories.length > 0 && <section className="mt-10" aria-labelledby="related-stories-title"><h3 id="related-stories-title" className="font-display text-xl font-extrabold">{en ? "Related card stories" : "함께 볼 카드뉴스"}</h3><ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{relatedStories.map((story) => <li key={story.id}><StoryTile story={story} en={en} /></li>)}</ul></section>}</>;
}
