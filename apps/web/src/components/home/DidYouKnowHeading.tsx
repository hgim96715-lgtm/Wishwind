"use client";

import Image from "next/image";
import Link from "@/i18n/Link";
import { useLang } from "@/components/home/HomeLangContext";

export function DidYouKnowHeading({ isToday }: { isToday: boolean }) {
  const { lang } = useLang();
  return (
    <div className="home-story-heading mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
      <div className="flex items-center gap-3">
        <Image src="/images/rooms/changes-character.webp" alt="" width={128} height={128} unoptimized className="size-14 shrink-0 object-contain md:size-16" />
        <div>
        <h2 className="font-display text-2xl font-extrabold tracking-[-0.01em] md:text-3xl">{lang === "en" ? "Baramong's stories" : "바라몽의 이야기"}</h2>
        <p className="mt-1.5 text-sm text-muted">{lang === "en" ? (isToday ? "What happened on this day." : "Laws and habits that cases left behind.") : (isToday ? "오늘 같은 날 있었던 일이에요." : "사건이 남긴 법과 습관을 카드로 정리했어요.")}</p>
        </div>
      </div>
      <Link href="/changes" className="inline-flex min-h-9 shrink-0 items-center gap-1 self-start whitespace-nowrap rounded-full bg-surface px-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-foreground hover:text-background sm:self-auto">
        {lang === "en" ? "All stories" : "이야기 모두 보기"}
      </Link>
    </div>
  );
}
