"use client";

import { useLang } from "@/components/home/HomeLangContext";

export function HomeStoryPlaceholder() {
  const { lang } = useLang();
  return <div className="flex min-h-[9.5rem] flex-col justify-center rounded-2xl border border-line bg-surface p-4 sm:p-5">
    <div aria-hidden className="mb-4 h-2 w-16 rounded-full bg-jade/20" />
    <p className="text-sm leading-6 text-muted">{lang === "en" ? "Discover Baramong’s stories and the changes cases inspired here." : "이곳에서 바라몽의 이야기와 사건이 바꾼 것들을 살펴볼 수 있습니다."}</p>
    <button type="button" onClick={() => window.location.reload()} className="mt-2 inline-flex min-h-10 items-center self-start text-xs font-medium text-jade-ink underline underline-offset-2">{lang === "en" ? "Refresh" : "새로고침"}</button>
  </div>;
}
