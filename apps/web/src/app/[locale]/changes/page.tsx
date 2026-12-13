import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/metadata";
import Link from "@/i18n/Link";
import { Suspense } from "react";
import { getChanges } from "@/lib/cases/changes";
import { ChangesExplorer } from "./ChangesExplorer";
import { StoryFan } from "@/components/home/HomeStories";
import { PageHero, PageShell, SectionHead } from "@/components/v2/PageShell";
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
    <PageShell room="changes">
      <HashScroll />
      <PageHero
        room="changes"
        eyebrow="Baramong's Stories"
        title={t.rooms.changes.title}
        lede={t.rooms.changes.description}
        character="changes"
        facts={
          <nav aria-label={en ? "Story type" : "이야기 종류"} className="pv2-jump">
            <a href="#card-stories" className="hv2-chip pv2-chip-on">{t.rooms.changes.cardStories}</a>
            <a href="#case-changes" className="hv2-chip">{t.rooms.changes.caseChanges}</a>
          </nav>
        }
      />
      <Suspense fallback={<CardSkeleton en={en} />}><CardSection en={en} /></Suspense>
      <section id="case-changes" className="pv2-section" aria-labelledby="case-changes-title">
        <SectionHead id="case-changes-title" eyebrow="What Changed" title={t.rooms.changes.caseChanges} sub={en ? "Laws, policies and annual days of remembrance that came out of cases." : "사건을 계기로 생긴 법과 제도, 매년 기억하는 날을 모았습니다."} />
        <Suspense fallback={<ChangeSkeleton en={en} />}>
          <ChangeList searchParams={searchParams} en={en} />
        </Suspense>
      </section>
    </PageShell>
  );
}

function CardSkeleton({ en }: { en: boolean }) {
  return (
    <section className="pv2-section !pt-4" role="status" aria-label={en ? "Loading card stories" : "카드뉴스를 불러오는 중"}>
      <div className="sk-stack">
        <span className="sk-line" style={{ width: "7rem" }} />
        <span className="sk-line sk-line--xl" style={{ width: "min(100%, 15rem)" }} />
        <span className="sk-line" style={{ width: "min(100%, 24rem)" }} />
      </div>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
        {[0, 1, 2].map((i) => (
          <li key={i} className="sk-panel" style={{ minHeight: "21rem", display: "flex", flexDirection: "column", gap: "0.8rem", alignItems: "flex-start" }}>
            <span className="sk sk-blob" style={{ width: "10.5rem", height: "12.5rem", margin: "1rem 0 0 2.5rem", borderRadius: "0.8rem" }} />
            <span className="sk-line" style={{ width: "30%", marginTop: "0.6rem" }} />
            <span className="sk-line sk-line--lg" style={{ width: "80%" }} />
            <span className="sk-line" style={{ width: "95%" }} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function ChangeSkeleton({ en }: { en: boolean }) {
  return (
    <div className="sk-stack mt-8" role="status" aria-label={en ? "Loading" : "불러오는 중"}>
      {[0, 1, 2].map((i) => (
        <div key={i} className="sk-panel" style={{ display: "flex", flexDirection: "column", gap: "0.7rem", minHeight: "8rem" }}>
          <span className="sk-line" style={{ width: "25%" }} />
          <span className="sk-line sk-line--lg" style={{ width: "70%" }} />
          <span className="sk-line" style={{ width: "92%" }} />
        </div>
      ))}
    </div>
  );
}

/** 카드뉴스 한 묶음: 앞 장 세 장을 겹쳐 두고 마우스를 올리면 펼쳐짐 */
function StoryTile({ story, en }: { story: CardStory; en: boolean }) {
  return (
    <Link href={`/changes/cards/${story.id}`} className="pv2-card pv2-story group flex h-full flex-col p-5 outline-none focus-visible:ring-2 focus-visible:ring-foreground sm:p-6">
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
    <section id="card-stories" className="pv2-section !pt-4" aria-labelledby="card-stories-title">
      <SectionHead id="card-stories-title" eyebrow="Card Stories" title={en ? "Baramong's card stories" : "바라몽의 카드뉴스"} sub={en ? "Useful things to know, one card at a time." : "알아두면 도움이 되는 이야기를 한 장씩 넘겨 보세요."} />
      {stories.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-surface px-6 py-10 text-center text-sm text-muted">{en ? "No card stories yet." : "아직 공개된 카드뉴스가 없습니다."}</p>
      ) : (
        <ul className="-mx-5 -mb-4 mt-0 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 py-8 sm:mb-0 sm:mt-6 sm:py-0 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden">
          {stories.slice(0, 6).map((story) => <li key={story.id} className="w-[76%] shrink-0 snap-start sm:w-auto"><StoryTile story={story} en={en} /></li>)}
        </ul>
      )}
      {stories.length > 6 && (
        <Link href="/changes/cards" className="hv2-chip mt-4 w-fit">{en ? `All ${stories.length} card stories` : `카드뉴스 전체 ${stories.length}개 보기`}</Link>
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
