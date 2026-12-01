import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { HomeLogo } from "@/components/common/HomeLogo";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { getChanges } from "@/lib/cases/changes";
import { ChangesExplorer } from "./ChangesExplorer";

export const metadata: Metadata = {
  alternates: { canonical: "/changes" },
  title: "사건이 바꾼 것들",
  description: "사건을 계기로 생긴 법과 기념일, 제도를 모았습니다. 무엇이 바뀌었는지 보고 사건 기록으로 이어 봅니다.",
};

export default function ChangesPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-12 pt-6 md:py-16">
      <MobileSiteHeader />
      <div className="hidden md:block"><HomeLogo /></div>
      <div className="mt-2 flex items-center gap-4 md:mt-10">
        <Image src="/images/rooms/changes-character.webp" alt="" width={256} height={256} priority className="size-16 shrink-0 object-contain sm:size-20" />
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-subtle">What changed</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">사건이 바꾼 것들</h1>
        </div>
      </div>
      <p className="mt-3 leading-7 text-muted">
        사건을 기억하는 마음이 법과 제도, 추모의 날로 이어졌습니다. 어떤 이야기가 변화를 만들었는지 함께 살펴봅니다.
      </p>
      <Suspense fallback={<p className="mt-10 text-sm text-subtle">불러오는 중입니다…</p>}>
        <ChangeList />
      </Suspense>
    </main>
  );
}

async function ChangeList() {
  const items = await getChanges();
  if (items.length === 0) {
    return <p className="mt-10 text-sm text-subtle">아직 정리된 내용이 없습니다. 곧 채워 넣겠습니다.</p>;
  }
  return <ChangesExplorer items={items} />;
}
