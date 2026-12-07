"use client";


import Link from "@/i18n/Link";
import { useEffect, useRef, useState } from "react";
import { LuPlay } from "react-icons/lu";
import { useLang } from "@/components/home/HomeLangContext";
import { CATEGORY_COLOR, CASE_STAMP, caseLabels } from "@/lib/cases/labels";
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

export function ReelCasesDisplay({ items, titleId = "reel-cases-title" }: { items: ReelItem[]; titleId?: string }) {
  const { lang } = useLang();
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (items.length === 0 && listRef.current) listRef.current.scrollLeft = 0;
  }, [items.length]);

  return (
    <section aria-labelledby={titleId} className="mb-16 md:mb-24">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div>
          <h2 id={titleId} className="font-display text-2xl font-extrabold tracking-[-0.01em] md:text-3xl">
            {lang === "en" ? "Cases in our videos" : "영상으로 다룬 사건"}
          </h2>
          <p className="mt-1.5 text-sm text-muted">{lang === "en" ? "Pick up where the video left off." : "영상에서 본 사건을 이어서 읽어 보세요."}</p>
        </div>
        <Link href="/reels" className="inline-flex min-h-9 shrink-0 items-center gap-1 self-start whitespace-nowrap rounded-full bg-surface px-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-foreground hover:text-background sm:self-auto">
          {lang === "en" ? "All videos" : "영상 모두 보기"}
        </Link>
      </div>

      <ul ref={listRef} className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-3 overflow-x-auto px-6 pb-2 [scrollbar-width:none] md:gap-4 [&::-webkit-scrollbar]:hidden">
        {items.length === 0 && [0, 1, 2, 3].map((slot) => (
          <li key={slot} aria-hidden="true" className="aspect-[3/4] w-[11.5rem] shrink-0 snap-start rounded-2xl bg-surface md:w-[13.5rem]" />
        ))}
        {items.map((c, index) => (
          <li key={c.slug} className="w-[11.5rem] shrink-0 snap-start md:w-[13.5rem]">
            <HomeReelCard c={c} eager={index < 4} highPriority={index === 0} latest={index === 0} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 세로 영상 모양 카드. 이미지가 있으면 그림 위에 제목, 없으면 줄 친 종이 카드에 연도와 제목 */
export function HomeReelCard({ c, eager = false, highPriority = false, latest = false }: { c: ReelItem; eager?: boolean; highPriority?: boolean; latest?: boolean }) {
  const { lang } = useLang();
  const showUnsolved = c.category === "OTHER" && c.status === "UNSOLVED";
  const color = showUnsolved ? CASE_STAMP.UNSOLVED.color : (CATEGORY_COLOR[c.category] ?? "#888");
  const L = caseLabels(lang);
  const label = showUnsolved ? L.stamp.UNSOLVED.label : L.category[c.category];
  const year = occurredYear(c.occurredAt);
  const badgeText = lang === "en" ? "Latest" : "최근 영상";
  // 사진 위에서는 어두운 알약에 밝은 글자(사진이 밝아도 읽힘), 종이 카드에서는 브랜드색 알약
  const photoBadge = latest && <span className="ml-auto rounded-full bg-[#1f1a14]/75 px-2.5 py-0.5 text-[0.6875rem] font-bold text-[#fff6e6] ring-1 ring-white/25 backdrop-blur-sm">{badgeText}</span>;
  const paperBadge = latest && <span className="ml-auto rounded-full bg-brand-fg px-2.5 py-0.5 text-[0.6875rem] font-bold text-surface">{badgeText}</span>;

  if (!c.thumbnailUrl) {
    return (
      <Link
        href={`/cases/${c.slug}`}
        className="group relative flex aspect-[3/4] flex-col overflow-hidden rounded-2xl bg-surface p-4 outline-none transition-transform duration-300 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-foreground motion-reduce:transition-none [background-image:repeating-linear-gradient(180deg,transparent_0_23px,var(--line)_23px_24px)]"
      >
        <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold text-muted">
          <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: color }} />
          {label}
          {paperBadge}
        </p>
        <span aria-hidden className="mt-auto font-display text-[2.6rem] font-extrabold leading-none text-foreground/25">{year ?? ""}</span>
        <p className="mt-3 font-display text-[1rem] font-extrabold leading-snug break-keep group-hover:text-brand-fg">{c.title}</p>
        {c.location && <p className="mt-1 line-clamp-1 text-[0.6875rem] text-muted">{c.location}</p>}
      </Link>
    );
  }

  return (
    <Link
      href={`/cases/${c.slug}`}
      className="group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-surface outline-none focus-visible:ring-2 focus-visible:ring-foreground"
    >
      <div aria-hidden className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none">
        <ReelThumbnail key={c.thumbnailUrl} url={c.thumbnailUrl} category={c.category} eager={eager} highPriority={highPriority} />
      </div>
      {/* 밝은 사진(불빛·눈) 위에서도 글자가 읽히게: 아래쪽을 길고 부드럽게 어둡히고, 글자 뒤만 살짝 흐림 */}
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgb(22_17_12/0.97)_0%,rgb(22_17_12/0.88)_26%,rgb(22_17_12/0.6)_48%,rgb(22_17_12/0.18)_70%,transparent_88%)]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[62%] backdrop-blur-[3px] [mask-image:linear-gradient(to_top,#000_45%,transparent)]" />
      <div className="absolute inset-x-0 bottom-0 p-3.5 text-[#f6f1e7]">
        <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold [text-shadow:0_1px_2px_rgb(0_0_0/0.6)]">
          <span aria-hidden className="size-1.5 rounded-full ring-1 ring-white/50" style={{ backgroundColor: color }} />
          {label}
          {photoBadge}
        </p>
        <p className="mt-1.5 line-clamp-3 font-display text-[1rem] font-extrabold leading-snug break-keep [overflow-wrap:anywhere] [text-shadow:0_1px_2px_rgb(0_0_0/0.65),0_0_14px_rgb(0_0_0/0.4)]">{c.title}</p>
        {(year || c.location) && <p className="mt-1 line-clamp-1 text-[0.6875rem] text-[#f6f1e7]/85 [text-shadow:0_1px_2px_rgb(0_0_0/0.6)]">{[year, c.location].filter(Boolean).join(", ")}</p>}
      </div>
    </Link>
  );
}
