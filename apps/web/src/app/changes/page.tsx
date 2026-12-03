import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { HomeLogo } from "@/components/common/HomeLogo";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { getChanges } from "@/lib/cases/changes";
import { ChangesExplorer } from "./ChangesExplorer";
import { CardStoryPreview } from "@/components/card-stories/CardStoryPreview";

export const metadata: Metadata = {
  alternates: { canonical: "/changes" },
  title: "바라몽의 알고 계셨나요?",
  description: "바라몽과 함께 알아보는 카드뉴스와 사건이 바꾼 법, 제도, 기억하는 날을 살펴봅니다.",
};

export default function ChangesPage({ searchParams }: { searchParams: Promise<{ case?: string }> }) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-12 pt-6 md:py-16">
      <MobileSiteHeader />
      <div className="hidden md:block"><HomeLogo /></div>
      <div className="mt-2 flex items-center gap-4 md:mt-10">
        <Image src="/images/rooms/changes-character.webp" alt="" width={256} height={256} priority className="size-16 shrink-0 object-contain sm:size-20" />
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-subtle">Did you know?</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">알고 계셨나요?</h1>
        </div>
      </div>
      <p className="mt-3 leading-7 text-muted">
        바라몽과 함께 알아두면 좋은 이야기와 사건이 바꾼 것들을 살펴봅니다.
      </p>
      <nav aria-label="이야기 종류" className="mt-6 flex flex-wrap gap-2 text-sm font-semibold">
        <a href="#card-stories" className="rounded-full border border-line bg-surface px-4 py-2 hover:border-jade">카드뉴스</a>
        <a href="#case-changes" className="rounded-full border border-line bg-surface px-4 py-2 hover:border-jade">사건이 바꾼 것들</a>
      </nav>
      <Suspense fallback={null}><CardSection /></Suspense>
      <section id="case-changes" className="mt-12 scroll-mt-6" aria-labelledby="case-changes-title">
        <p className="text-xs font-semibold text-jade-ink">기억에서 변화로</p>
        <h2 id="case-changes-title" className="mt-1 text-xl font-bold">사건이 바꾼 것들</h2>
        <p className="mt-1 text-sm leading-6 text-muted">사건을 계기로 생긴 법과 제도, 기억하는 날을 모았습니다.</p>
      <Suspense fallback={<p className="mt-10 text-sm text-subtle">불러오는 중입니다…</p>}>
        <ChangeList searchParams={searchParams} />
      </Suspense>
      </section>
    </main>
  );
}

async function CardSection() {
  const { publishedStories } = await import("@/lib/card-stories");
  const stories = await publishedStories();
  if (!stories.length) return <section id="card-stories" className="mt-10 scroll-mt-6"><h2 className="text-xl font-bold">카드뉴스</h2><p className="mt-3 rounded-xl border border-dashed border-line p-5 text-sm text-muted">아직 공개된 카드뉴스가 없습니다.</p></section>;
  return <section id="card-stories" className="mt-10 scroll-mt-6" aria-labelledby="card-stories-title">
        <div className="mb-4"><p className="text-xs font-semibold text-jade-ink">바라몽의 이야기</p><h2 id="card-stories-title" className="mt-1 text-xl font-bold">카드뉴스</h2><p className="mt-1 text-sm text-muted">알아두면 도움이 되는 이야기를 한 장씩 살펴보세요.</p></div>
        <div className="grid gap-3 sm:grid-cols-2">{stories.map((story) => <CardStoryPreview key={story.id} story={story} />)}</div>
      </section>;
}

async function ChangeList({ searchParams }: { searchParams: Promise<{ case?: string }> }) {
  const caseSlug = (await searchParams).case;
  const items = await getChanges();
  if (items.length === 0) {
    return <p className="mt-10 text-sm text-subtle">아직 정리된 내용이 없습니다. 곧 채워 넣겠습니다.</p>;
  }
  const { publishedStories } = await import("@/lib/card-stories");
  const relatedStories = caseSlug ? (await publishedStories()).filter((story) => story.relatedCaseSlug === caseSlug) : [];
  return <><ChangesExplorer items={items} initialCaseSlug={caseSlug} />{relatedStories.length > 0 && <section className="mt-10" aria-labelledby="related-stories-title"><h3 id="related-stories-title" className="text-lg font-semibold">함께 볼 카드뉴스</h3><div className="mt-4 grid gap-3 sm:grid-cols-2">{relatedStories.map((story) => <CardStoryPreview key={story.id} story={story} />)}</div></section>}</>;
}
