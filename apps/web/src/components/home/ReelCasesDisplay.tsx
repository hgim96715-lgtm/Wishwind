"use client";

import { LinkArrow } from "@/components/common/LinkArrow";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LuPlay } from "react-icons/lu";
import { useLang } from "@/components/home/HomeLangContext";
import { CATEGORY_LABEL, CATEGORY_COLOR, CASE_STAMP } from "@/lib/cases/labels";
import type { CaseCategory, CaseStatus } from "@/lib/cases/types";

export interface ReelItem {
  slug: string;
  title: string;
  category: CaseCategory;
  status: CaseStatus;
  occurredAt: string | null;
  location: string | null;
  thumbnailUrl?: string | null;
}

/** 카테고리별 아카이브 플레이스홀더 패턴 (SVG) */
function ArchivePlaceholder({ category }: { category: CaseCategory }) {
  const color = CATEGORY_COLOR[category] ?? "#888";
  return (
    <svg viewBox="0 0 112 84" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
      <rect width="112" height="84" fill={`${color}18`} />
      {[14, 28, 42, 56, 70, 84, 98].map((x) => (
        <line key={`v${x}`} x1={x} y1="0" x2={x} y2="84" stroke={`${color}22`} strokeWidth="0.5" />
      ))}
      {[14, 28, 42, 56, 70].map((y) => (
        <line key={`h${y}`} x1="0" y1={y} x2="112" y2={y} stroke={`${color}22`} strokeWidth="0.5" />
      ))}
      {/* 중앙 아카이브 아이콘 */}
      <g transform="translate(56,42)" opacity="0.5">
        <rect x="-14" y="-10" width="28" height="22" rx="2" fill="none" stroke={color} strokeWidth="1.5" />
        <rect x="-10" y="-7" width="20" height="3" rx="1" fill={color} fillOpacity="0.6" />
        <rect x="-10" y="-1" width="14" height="2" rx="1" fill={color} fillOpacity="0.4" />
        <rect x="-10" y="4" width="10" height="2" rx="1" fill={color} fillOpacity="0.3" />
        <circle cx="8" cy="5" r="3" fill="none" stroke={color} strokeWidth="1.2" />
        <line x1="10" y1="7" x2="13" y2="10" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function ReelThumbnail({ url, category, eager, highPriority }: { url: string | null | undefined; category: CaseCategory; eager: boolean; highPriority: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) return <ArchivePlaceholder category={category} />;
  return (
    <div className="relative h-full w-full">
      <div className="absolute inset-0 bg-line/60 motion-safe:animate-pulse" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="relative h-full w-full object-cover" loading={eager ? "eager" : "lazy"} fetchPriority={highPriority ? "high" : "auto"} decoding="async" onError={() => setFailed(true)} />
    </div>
  );
}

function occurredYear(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).getFullYear().toString();
}

export function ReelCasesDisplay({ items }: { items: ReelItem[] }) {
  const { lang } = useLang();
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (items.length === 0 && listRef.current) listRef.current.scrollLeft = 0;
  }, [items.length]);

  return (
    <section aria-labelledby="reel-cases-title" className="mb-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="reel-cases-title" className="flex items-center gap-1.5 text-sm font-semibold">
          <LuPlay aria-hidden className="size-3.5 fill-brand-fg text-brand-fg" />
          {lang === "en" ? "Cases in Videos" : "영상으로 다룬 사건"}
        </h2>
        <Link
          href="/reels"
          className="shrink-0 whitespace-nowrap text-xs text-muted transition-colors hover:text-foreground"
        >
          {lang === "en" ? "See all" : "전체 보기"} <LinkArrow />
        </Link>
      </div>

      <p className="mb-3 text-xs leading-5 text-muted">{lang === "en" ? "Explore the stories behind our recent videos. Swipe to see more." : "영상에서 만난 사건의 이야기를 더 살펴보세요. 옆으로 넘겨 다른 사건도 볼 수 있습니다."}</p>
      {/* 모든 카드가 가장 긴 내용에 맞춰 같은 높이로 늘어남 */}
      <ul ref={listRef} className="-mx-6 flex snap-x snap-mandatory scroll-px-6 items-stretch gap-3 overflow-x-auto px-6 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.length === 0 && <li className="flex min-h-[19rem] w-[190px] shrink-0 snap-start flex-col rounded-xl border border-line bg-surface p-3">
          <div aria-hidden className="mx-1 mt-3 mb-4 rounded-sm bg-[#eee6d5] p-1.5 pb-4"><div className="aspect-[4/3] bg-line/60" /></div>
          <p className="mt-2 text-sm leading-6 text-muted">{lang === "en" ? "Stories will appear here when available." : "이곳에서 영상으로 다룬 사건을 살펴볼 수 있습니다."}</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-3 inline-flex min-h-10 items-center self-start text-xs font-medium text-jade-ink underline underline-offset-2">{lang === "en" ? "Refresh" : "새로고침"}</button>
        </li>}
        {items.length === 0 && [1, 2, 3, 4].map((slot) => <li key={slot} aria-hidden="true" className="min-h-[19rem] w-[190px] shrink-0 snap-start rounded-xl border border-line bg-surface p-3">
          <div className="mx-1 mt-3 mb-4 rounded-sm bg-[#eee6d5] p-1.5 pb-4"><div className="aspect-[4/3] bg-line/60" /></div>
          <div className="h-4 w-11 rounded bg-line/70" />
          <div className="mt-2 h-4 w-4/5 rounded bg-line/70" />
          <div className="mt-2 h-3 w-3/5 rounded bg-line/70" />
        </li>)}
        {items.map((c, index) => (
          <li key={c.slug} className="flex min-h-[19rem] w-[190px] shrink-0 snap-start">
            <ReelCaseCard c={c} eager={index < 5} highPriority={index === 0} featured={index === 0} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 홈과 전체 목록에서 같은 사건 카드 디자인을 사용함 */
export function ReelCaseCard({ c, eager = false, highPriority = false, featured = false }: { c: ReelItem; eager?: boolean; highPriority?: boolean; featured?: boolean }) {
  const { lang } = useLang();
  // 범죄 유형을 확정할 수 없는 미해결 사건은 기타 대신 사건 상태를 보여 줌.
  const showUnsolved = c.category === "OTHER" && c.status === "UNSOLVED";
  const badgeColor = showUnsolved ? CASE_STAMP.UNSOLVED.color : (CATEGORY_COLOR[c.category] ?? "#888");
  const badgeLabel = showUnsolved ? CASE_STAMP.UNSOLVED.label : CATEGORY_LABEL[c.category];
  return (
  <Link
    href={`/cases/${c.slug}`}
    className="group flex h-full w-full flex-col rounded-xl border border-line bg-surface p-3 outline-none transition-colors hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-brand-fg"
  >
    {/* 사건별 실제 이미지가 없어 기존 아카이브 그림을 폴라로이드 틀에 담음 */}
    <div className="relative mt-2 mb-4 px-1 pt-1" aria-hidden="true">
      <div className="absolute left-1/2 top-0 z-10 h-3 w-12 -translate-x-1/2 rounded-sm bg-[#d7c9ad]/90 shadow-sm" />
      <div className="rounded-sm bg-[#eee6d5] p-1.5 pb-4 shadow-[0_3px_12px_rgba(0,0,0,0.28)]">
        <div className="aspect-[4/3] overflow-hidden bg-[#e2d8c5]">
          <ReelThumbnail key={c.thumbnailUrl ?? "placeholder"} url={c.thumbnailUrl} category={c.category} eager={eager} highPriority={highPriority} />
        </div>
      </div>
    </div>
    <div className="flex flex-1 flex-col items-start">
      <span
        className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold"
        style={{ color: badgeColor, background: `${badgeColor}18` }}
      >
        {badgeLabel}
      </span>
      {featured && <span className="mt-2 text-[11px] font-semibold text-brand-fg">{lang === "en" ? "Latest video" : "최근 영상"}</span>}
      <p className="mt-2 w-full text-sm font-semibold leading-snug [overflow-wrap:anywhere]">{c.title}</p>
      <p className="mt-1 w-full text-xs leading-relaxed text-muted [overflow-wrap:anywhere]">
        {[occurredYear(c.occurredAt), c.location].filter(Boolean).join(" · ")}
      </p>
    </div>
  </Link>
  );
}
