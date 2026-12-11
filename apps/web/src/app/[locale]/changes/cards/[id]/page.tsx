import { Suspense } from "react";
import Image from "next/image";
import Link from "@/i18n/Link";
import { notFound } from "next/navigation";
import { LuArrowLeft, LuArrowRight, LuArrowUpRight } from "react-icons/lu";
import { CardStorySlides } from "@/components/card-stories/CardStorySlides";
import { StoryReading } from "@/components/card-stories/StoryReading";
import { StoryFan } from "@/components/home/HomeStories";
import { PageShell, SectionHead } from "@/components/v2/PageShell";
import { publishedStories, publishedStory } from "@/lib/card-stories";
import { getT } from "@/i18n/server";

export default async function StoryPage({ params }: PageProps<"/[locale]/changes/cards/[id]">) {
  const { locale } = await getT();
  const en = locale === "en";
  return (
    <PageShell room="changes">
      <Suspense fallback={<p className="pt-28 text-[color:var(--ink-soft)]">{en ? "Loading the story…" : "이야기를 불러오는 중입니다…"}</p>}>
        {params.then(({ id }) => <Story id={id} en={en} />)}
      </Suspense>
    </PageShell>
  );
}

async function Story({ id, en }: { id: string; en: boolean }) {
  const lang = en ? "en" : undefined;
  const story = await publishedStory(id, lang);
  if (!story || !story.slides.length) notFound();
  const others = (await publishedStories(lang)).filter((s) => s.id !== story.id).slice(0, 3);

  return (
    <>
      <div className="pv2-story-page">
        <Link href="/changes#card-stories" className="hv2-chip w-fit">
          <LuArrowLeft aria-hidden className="size-4" />
          {en ? "All card stories" : "카드뉴스 모아 보기"}
        </Link>

        <div className="pv2-story-grid">
          <header className="pv2-story-head">
              <p className="hv2-eyebrow">Baramong&apos;s Card Story</p>
              <h1 className="pv2-title">{story.title}</h1>
              <p className="pv2-lede">{story.summary}</p>
          </header>
          {/* 바람에 실려 온 카드 묶음: 수채 번짐 위에서 한 장씩 넘김 (넓은 화면에서는 읽는 동안 따라옴) */}
          <div className="pv2-deck">
            <span aria-hidden className="pv2-deck__wash" />
            <svg aria-hidden viewBox="-60 -60 120 120" className="pv2-deck__pin">
              {[0, 90, 180, 270].map((r, i) => <path key={r} transform={`rotate(${r})`} d="M0 0 L0 -54 Q35 -51 39 -15 Z" fill={i % 2 ? "#946d27" : "#d3a654"} />)}
              <circle r="5" fill="#fff8ea" />
            </svg>
            <div className="pv2-deck__cards"><CardStorySlides slides={story.slides} en={en} /></div>
          </div>

          <article className="pv2-story-body min-w-0">

            <StoryReading body={story.body} en={en} />

            <div className="pv2-card mt-8 flex items-start gap-4 p-5">
              <Image src="/images/rooms/changes-character.webp" alt="" width={128} height={128} unoptimized className="size-12 shrink-0 object-contain" />
              <div className="min-w-0 text-sm">
                <details className="pv2-src">
                  <summary className="font-semibold">{en ? "Source" : "출처"}</summary>
                  <a href={story.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-flex items-start gap-1 break-all font-semibold text-[color:var(--accent)]">
                    {story.sourceTitle}
                    <LuArrowUpRight aria-hidden className="mt-0.5 size-4 shrink-0" />
                  </a>
                  <p className="mt-1.5 text-xs text-[color:var(--ink-faint)]">{en ? `Checked on ${story.checkedOn.slice(0, 10)}.` : `${story.checkedOn.slice(0, 10)}에 자료를 확인했어요.`}</p>
                </details>
              </div>
            </div>

            {story.relatedCaseSlug && (
              <Link href={`/cases?file=${encodeURIComponent(story.relatedCaseSlug)}`} className="pv2-casefile mt-4">
                <span className="pv2-casefile__tab">Case File</span>
                <span className="min-w-0">
                  <span className="block text-xs text-[color:var(--ink-soft)]">{en ? "The case behind this story" : "이 이야기가 나온 사건"}</span>
                  <span className="mt-0.5 block font-[family-name:var(--serif-ko)] text-lg font-bold">{en ? "Open the case file" : "사건 파일 펼쳐 보기"}</span>
                </span>
                <LuArrowRight aria-hidden className="size-5 shrink-0" />
              </Link>
            )}
          </article>
        </div>
      </div>

      {others.length > 0 && (
        <section aria-labelledby="more-stories-title" className="pv2-section">
          <SectionHead id="more-stories-title" eyebrow="More Stories" title={en ? "More card stories" : "다른 카드뉴스도 넘겨 보세요"} />
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((s) => (
              <li key={s.id}>
                <Link href={`/changes/cards/${s.id}`} className="pv2-card pv2-story group flex h-full flex-col p-5">
                  <div className="flex justify-center py-3">
                    <StoryFan story={s} className="relative ml-10 aspect-[4/5] w-32" />
                  </div>
                  <h3 className="mt-3 font-[family-name:var(--serif-ko)] text-lg font-bold leading-snug break-keep group-hover:text-[color:var(--brand-fg)]">{s.title}</h3>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-[color:var(--ink-soft)]">{s.summary}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
