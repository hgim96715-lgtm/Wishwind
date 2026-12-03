import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { HomeLogo } from "@/components/common/HomeLogo";
import { CardStorySlides } from "@/components/card-stories/CardStorySlides";
import { publishedStory } from "@/lib/card-stories";

export default function StoryPage({ params }: PageProps<"/changes/cards/[id]">) {
  return <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-6 md:py-16"><MobileSiteHeader /><div className="hidden md:block"><HomeLogo /></div><Suspense fallback={<p className="mt-8 text-muted">이야기를 불러오는 중입니다…</p>}>{params.then(({ id }) => <Story id={id} />)}</Suspense></main>;
}
async function Story({ id }: { id: string }) {
  const story = await publishedStory(id);
  if (!story || !story.slides.length) notFound();
  return <div className="mx-auto max-w-3xl md:mt-10"><Link href="/changes#card-stories" className="text-sm text-muted">← 알고 계셨나요?로 돌아가기</Link><p className="mt-6 text-xs font-semibold text-jade-ink">바라몽의 알고 계셨나요? · 카드뉴스</p><h1 className="mt-2 text-2xl font-bold sm:text-3xl">{story.title}</h1><p className="mt-3 text-sm text-muted">{story.summary}</p><div className="mt-8"><CardStorySlides slides={story.slides} /></div><article className="mt-10 rounded-2xl border border-line bg-surface p-5 sm:p-7"><h2 className="text-lg font-semibold">글로 함께 읽기</h2><p className="mt-4 whitespace-pre-line text-sm leading-7 text-muted sm:text-base">{story.body}</p><div className="mt-7 border-t border-line pt-5 text-sm"><h2 className="font-semibold">출처</h2><a href={story.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block break-all text-jade-ink underline">{story.sourceTitle} ↗</a><p className="mt-2 text-xs text-subtle">자료 확인: {story.checkedOn.slice(0, 10)}</p></div></article></div>;
}
