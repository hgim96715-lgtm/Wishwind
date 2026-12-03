import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LuMegaphone, LuSend } from "react-icons/lu";
import { BriefingFeed, BriefingSkeleton } from "@/components/briefing/BriefingFeed";
import { RoomHeader } from "@/components/room/RoomHeader";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { RoomEntrance } from "@/components/room/RoomEntrance";
import { CardStoryPreview } from "@/components/card-stories/CardStoryPreview";
import { featuredCardStory } from "@/lib/card-stories";

export const metadata: Metadata = {
  alternates: { canonical: "/briefing" },
  title: "브리핑룸",
  description: "오늘의 새 소식, 새로 등록된 실종자, 최근 사건 파일과 범죄·재범 공식 통계를 한곳에서 봅니다.",
};

export default function BriefingPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-6 md:py-16">
      <MobileSiteHeader />
      <RoomEntrance>
      <RoomHeader slug="briefing" />
      <Suspense fallback={<BriefingSkeleton />}>
        <BriefingFeed />
      </Suspense>
      <Suspense fallback={null}><BriefingCardStory /></Suspense>
      <section className="mt-14 flex flex-col items-start gap-3 rounded-xl border border-dashed border-line bg-surface/70 p-6 sm:flex-row sm:items-center">
        <LuMegaphone aria-hidden className="size-6 shrink-0 text-steel-ink" />
        <div className="flex-1">
          <p className="font-medium">잘못된 내용을 찾았거나, 바라는 점이 있나요?</p>
          <p className="text-sm text-muted">정정 요청, 문의, 의견을 남겨 주시면 확인하고 답변드립니다.</p>
        </div>
        <Link
          href="/contact"
          className="inline-flex items-center gap-1.5 rounded-md bg-foreground px-4 py-2 text-sm font-medium text-surface"
        >
          <LuSend aria-hidden className="size-4" />
          문의·의견 보내기
        </Link>
      </section>
      </RoomEntrance>
    </main>
  );
}

async function BriefingCardStory() {
  const story = await featuredCardStory();
  if (!story) return null;
  return <section className="mt-12" aria-labelledby="briefing-card-story-title">
        <p className="text-xs font-semibold text-jade-ink">바라몽의 알고 계셨나요?</p>
        <h2 id="briefing-card-story-title" className="mb-4 mt-1 text-lg font-semibold">함께 알아두면 좋은 이야기</h2>
        <CardStoryPreview story={story} compact />
      </section>;
}
