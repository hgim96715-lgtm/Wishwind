import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FaInstagram, FaYoutube } from "react-icons/fa";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { HomeLangProvider } from "@/components/home/HomeLangContext";
import { HomeReelCard } from "@/components/home/ReelCasesDisplay";
import { SceneBanner } from "@/components/scene/SceneBanner";
import { getReelCases } from "@/lib/cases/api";
import { INSTAGRAM_URL, YOUTUBE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "영상으로 다룬 사건",
  description: "위시윈드 영상에서 다룬 사건들을 최근 게시한 순서로 모았습니다.",
  alternates: { canonical: "/reels" },
};

export default function ReelCasesPage() {
  return (
    <div className="home-scene flex flex-1 flex-col">
      <main className="relative mx-auto w-full max-w-5xl flex-1 px-6 pb-20">
        <MobileSiteHeader overlay />
        <SceneBanner
          title="영상으로 다룬 사건"
          description="인스타그램과 유튜브에서 이야기한 사건을 최근 영상 순서로 모았습니다. 영상에서 다 담지 못한 기록을 이어서 읽어 보세요."
          character="video"
        />
        <Suspense fallback={<ReelGridSkeleton />}>
          <ReelCaseList />
        </Suspense>

        <section className="mt-20 flex flex-col gap-5 border-t border-line pt-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-extrabold">새 영상은 채널에서 먼저 올라와요</h2>
            <p className="mt-1.5 text-sm text-muted">수채화 카드뉴스와 짧은 영상으로 지난 사건을 다시 이야기합니다.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90">
              <FaInstagram aria-hidden className="size-4" /> 인스타그램
            </a>
            <a href={YOUTUBE_URL} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-5 text-sm font-semibold transition-colors hover:bg-foreground hover:text-background">
              <FaYoutube aria-hidden className="size-4" /> 유튜브
            </a>
            <Link href="/cases" className="inline-flex min-h-11 items-center rounded-full border border-line px-5 text-sm font-semibold transition-colors hover:bg-foreground hover:text-background">
              사건방 전체 보기
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

function ReelGridSkeleton() {
  return (
    <ul aria-hidden className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => <li key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-surface" />)}
    </ul>
  );
}

async function ReelCaseList() {
  let items: Awaited<ReturnType<typeof getReelCases>>;
  try {
    items = await getReelCases(true);
  } catch {
    return <p className="mt-6 rounded-2xl bg-surface px-6 py-10 text-center text-sm text-muted">사건 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>;
  }
  if (items.length === 0) return <p className="mt-6 rounded-2xl bg-surface px-6 py-10 text-center text-sm text-muted">아직 영상에 연결된 사건이 없습니다.</p>;
  return (
    <HomeLangProvider>
      <p className="mt-4 text-sm text-muted">모두 {items.length}건</p>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
        {items.map((c, i) => (
          <li key={c.slug} className="min-w-0">
            <HomeReelCard c={c} eager={i < 8} highPriority={i === 0} latest={i === 0} />
          </li>
        ))}
      </ul>
    </HomeLangProvider>
  );
}
