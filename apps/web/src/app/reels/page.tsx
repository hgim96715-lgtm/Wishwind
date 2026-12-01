import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { LuArrowRight } from "react-icons/lu";
import { HomeLogo } from "@/components/common/HomeLogo";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { ReelCaseCard } from "@/components/home/ReelCasesDisplay";
import { getReelCases } from "@/lib/cases/api";

export const metadata: Metadata = {
  title: "영상으로 다룬 사건",
  description: "위시윈드 영상에서 다룬 사건들을 최근 게시한 순서로 모았습니다.",
  alternates: { canonical: "/reels" },
};

export default function ReelCasesPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-6 md:py-16">
      <MobileSiteHeader />
      <div className="hidden md:block"><HomeLogo /></div>
      <div className="mt-2 flex items-center gap-4 md:mt-10">
        <Image src="/images/rooms/video-character.webp" alt="" width={256} height={256} priority className="size-16 shrink-0 object-contain sm:size-20" />
        <h1 className="text-3xl font-semibold tracking-tight">영상으로 다룬 사건</h1>
      </div>
      <p className="mt-3 text-sm leading-6 text-muted">위시윈드 영상에서 다룬 사건들을 최근 게시한 순서로 모았습니다.</p>
      <Suspense fallback={<p className="mt-8 text-sm text-muted">사건을 불러오는 중입니다…</p>}>
        <ReelCaseList />
      </Suspense>
      <div className="mt-10 border-t border-line pt-6">
        <Link href="/cases" className="inline-flex items-center gap-2 font-medium text-brand-fg hover:underline">사건방 전체 보기 <LuArrowRight aria-hidden className="size-4" /></Link>
      </div>
    </main>
  );
}

async function ReelCaseList() {
  let items: Awaited<ReturnType<typeof getReelCases>>;
  try {
    items = await getReelCases(true);
  } catch {
    return <p className="mt-8 text-sm text-muted">사건 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>;
  }
  if (items.length === 0) return <p className="mt-8 text-sm text-muted">아직 릴스에 연결된 사건이 없습니다.</p>;
  return (
    <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {items.map((c) => <li key={c.slug} className="min-w-0"><ReelCaseCard c={c} /></li>)}
    </ul>
  );
}
