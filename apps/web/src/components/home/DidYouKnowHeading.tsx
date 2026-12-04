"use client";

import Link from "next/link";
import { useLang } from "@/components/home/HomeLangContext";

export function DidYouKnowHeading({ isToday }: { isToday: boolean }) {
  const { lang } = useLang();
  return (
    <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
      <div>
        <h2 className="font-display text-2xl font-extrabold tracking-[-0.01em] md:text-3xl">{lang === "en" ? "Baramong's stories" : "바라몽의 이야기"}</h2>
        <p className="mt-1.5 text-sm text-muted">{lang === "en" ? (isToday ? "What happened on this day." : "Laws and habits that cases left behind.") : (isToday ? "오늘 같은 날 있었던 일이에요." : "사건이 남긴 법과 습관을 카드로 정리했어요.")}</p>
      </div>
      <Link href="/changes" className="self-start shrink-0 whitespace-nowrap text-sm font-medium text-muted sm:self-auto sm:pb-1 underline-offset-4 transition-colors hover:text-foreground hover:underline">
        {lang === "en" ? "All stories" : "이야기 모두 보기"}
      </Link>
    </div>
  );
}
