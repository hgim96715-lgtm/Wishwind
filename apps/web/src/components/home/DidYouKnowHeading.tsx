"use client";

import Link from "next/link";
import { LinkArrow } from "@/components/common/LinkArrow";
import { useLang } from "@/components/home/HomeLangContext";

export function DidYouKnowHeading({ isToday }: { isToday: boolean }) {
  const { lang } = useLang();
  const title = lang === "en"
    ? `${isToday ? "On this day" : "Did you know?"} · Changes sparked by cases`
    : `${isToday ? "오늘은" : "알고 계셨나요?"} · 사건이 바꾼 것들`;
  return (
    <div className="mb-3 flex items-start justify-between gap-2">
      <h2 className="flex min-w-0 items-start gap-1.5 text-sm font-semibold sm:text-base">
        <span className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full bg-jade-ink-soft" aria-hidden />
        <span className="min-w-0 [overflow-wrap:anywhere]">{title}</span>
      </h2>
      <Link href="/changes" className="shrink-0 whitespace-nowrap text-xs text-muted transition-colors hover:text-foreground">
        {lang === "en" ? "See all" : "모두 보기"} <LinkArrow />
      </Link>
    </div>
  );
}
