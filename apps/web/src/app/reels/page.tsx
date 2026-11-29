import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LuArrowRight, LuPlay } from "react-icons/lu";
import { HomeLogo } from "@/components/common/HomeLogo";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { ReelCaseCard } from "@/components/home/ReelCasesDisplay";
import { getReelCases } from "@/lib/cases/api";

export const metadata: Metadata = {
  title: "릴스에서 다룬 사건",
  description: "위시윈드 릴스에서 다룬 사건을 최근 게시 순서로 모았습니다.",
  alternates: { canonical: "/reels" },
};

export default function ReelCasesPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-6 md:py-16">
      <MobileSiteHeader />
      <div className="hidden md:block"><HomeLogo /></div>
      <div className="mt-2 md:mt-8">
        <p className="flex items-center gap-2 text-sm font-medium text-brand-fg"><LuPlay aria-hidden className="size-4 fill-current" /> Wishwind Reels</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">릴스에서 다룬 사건</h1>
        <p className="mt-3 text-sm leading-6 text-muted">위시윈드 릴스에서 만난 사건들을 최근 게시한 순서로 모았습니다.</p>
      </div>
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
