import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LuArrowLeft, LuArrowUpRight } from "react-icons/lu";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { HomeLogo } from "@/components/common/HomeLogo";
import { CardStorySlides } from "@/components/card-stories/CardStorySlides";
import { StoryFan } from "@/components/home/HomeStories";
import { publishedStories, publishedStory } from "@/lib/card-stories";

export default function StoryPage({ params }: PageProps<"/changes/cards/[id]">) {
  return (
    <div className="home-scene flex flex-1 flex-col">
      <main className="relative mx-auto w-full max-w-5xl flex-1 px-6 pb-20 pt-24 md:pt-8">
        <MobileSiteHeader overlay />
        <div className="hidden md:block"><HomeLogo /></div>
        <Suspense fallback={<p className="mt-8 text-muted">이야기를 불러오는 중입니다…</p>}>
          {params.then(({ id }) => <Story id={id} />)}
        </Suspense>
      </main>
    </div>
  );
}

async function Story({ id }: { id: string }) {
  const story = await publishedStory(id);
  if (!story || !story.slides.length) notFound();
  const others = (await publishedStories()).filter((s) => s.id !== story.id).slice(0, 3);

  return (
    <>
      <Link href="/changes#card-stories" className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-surface px-3.5 text-sm font-semibold transition-colors hover:bg-foreground hover:text-background md:mt-8">
        <LuArrowLeft aria-hidden className="size-4" />
        카드뉴스 모아 보기
      </Link>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-14">
        {/* 넘겨 보는 카드 (넓은 화면에서는 읽는 동안 따라옴) */}
        <div className="lg:sticky lg:top-8 lg:self-start">
          <CardStorySlides slides={story.slides} />
        </div>

        <article className="min-w-0">
          <p className="text-sm font-semibold text-jade-ink">바라몽의 카드뉴스</p>
          <h1 className="mt-2 font-display text-[clamp(1.75rem,5vw,2.6rem)] font-extrabold leading-[1.25] break-keep">{story.title}</h1>
          <p className="mt-4 text-[17px] leading-8 text-muted break-keep">{story.summary}</p>

          <div className="mt-10 border-t border-line pt-8">
            <h2 className="font-display text-xl font-extrabold">글로 함께 읽기</h2>
            <p className="mt-4 whitespace-pre-line text-[16px] leading-8">{story.body}</p>
          </div>

          <div className="mt-10 rounded-2xl bg-surface p-5 text-sm">
            <p className="font-semibold">출처</p>
            <a href={story.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-start gap-1 break-all text-jade-ink underline underline-offset-4">
              {story.sourceTitle}
              <LuArrowUpRight aria-hidden className="mt-0.5 size-4 shrink-0" />
            </a>
            <p className="mt-2 text-xs text-subtle">{story.checkedOn.slice(0, 10)}에 자료를 확인했어요.</p>
          </div>

          {story.relatedCaseSlug && (
            <Link href={`/cases/${story.relatedCaseSlug}`} className="mt-4 flex items-center justify-between gap-4 rounded-2xl bg-foreground px-5 py-4 text-background transition-opacity hover:opacity-90">
              <span>
                <span className="block text-xs opacity-70">이 이야기가 나온 사건</span>
                <span className="mt-0.5 block font-semibold">사건 파일 펼쳐 보기</span>
              </span>
              <LuArrowUpRight aria-hidden className="size-5" />
            </Link>
          )}
        </article>
      </div>

      {others.length > 0 && (
        <section aria-labelledby="more-stories-title" className="mt-24 border-t border-line pt-12">
          <h2 id="more-stories-title" className="font-display text-2xl font-extrabold">다른 카드뉴스도 넘겨 보세요</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((s) => (
              <li key={s.id}>
                <Link href={`/changes/cards/${s.id}`} className="group flex h-full flex-col rounded-3xl bg-surface p-5 transition-transform duration-300 hover:-translate-y-1 motion-reduce:transition-none">
                  <div className="flex justify-center py-3">
                    <StoryFan story={s} className="relative ml-10 aspect-[4/5] w-32" />
                  </div>
                  <h3 className="mt-3 font-display text-lg font-extrabold leading-snug break-keep group-hover:underline">{s.title}</h3>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-muted">{s.summary}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
