import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BriefingFeed, BriefingSkeleton } from "@/components/briefing/BriefingFeed";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { SceneBanner } from "@/components/scene/SceneBanner";

export const metadata: Metadata = {
  alternates: { canonical: "/briefing" },
  title: "브리핑룸",
  description: "오늘의 새 소식, 새로 등록된 실종자, 최근 사건 파일과 범죄·재범 공식 통계를 한곳에서 봅니다.",
};

export default function BriefingPage() {
  return (
    <div className="home-scene flex flex-1 flex-col">
      <main className="relative mx-auto w-full max-w-5xl flex-1 px-6 pb-16">
        <MobileSiteHeader overlay />
        <SceneBanner
          title="브리핑룸"
          description="새로운 사건 소식과 통계를 살펴보고, 실종된 한 사람을 함께 기억하는 곳입니다."
          character="briefing"
        />
        <Suspense fallback={<BriefingSkeleton />}>
          <BriefingFeed />
        </Suspense>

        <section className="mt-20 flex flex-col gap-5 border-t border-line pt-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight">잘못된 내용을 찾았거나, 바라는 점이 있나요?</h2>
            <p className="mt-1.5 text-sm text-muted">정정 요청, 문의, 의견을 남겨 주시면 확인하고 답변드립니다.</p>
          </div>
          <Link
            href="/contact"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
          >
            문의·의견 보내기
          </Link>
        </section>
      </main>
    </div>
  );
}
