"use client";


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
    <section aria-labelledby="reel-cases-title" className="mb-16 md:mb-24">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div>
          <h2 id="reel-cases-title" className="font-display text-2xl font-extrabold tracking-[-0.01em] md:text-3xl">
            {lang === "en" ? "Cases in our videos" : "영상으로 다룬 사건"}
          </h2>
          <p className="mt-1.5 text-sm text-muted">{lang === "en" ? "Pick up where the video left off." : "영상에서 본 사건을 이어서 읽어 보세요."}</p>
        </div>
        <Link href="/reels" className="self-start shrink-0 whitespace-nowrap text-sm font-medium text-muted sm:self-auto sm:pb-1 underline-offset-4 transition-colors hover:text-foreground hover:underline">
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

/** 홈 전용: 세로 영상 모양 카드. 그림 위에 제목을 얹음 */
function HomeReelCard({ c, eager, highPriority, latest }: { c: ReelItem; eager: boolean; highPriority: boolean; latest: boolean }) {
  const { lang } = useLang();
  const showUnsolved = c.category === "OTHER" && c.status === "UNSOLVED";
  const color = showUnsolved ? CASE_STAMP.UNSOLVED.color : (CATEGORY_COLOR[c.category] ?? "#888");
  const label = showUnsolved ? CASE_STAMP.UNSOLVED.label : CATEGORY_LABEL[c.category];
  const year = occurredYear(c.occurredAt);
  return (
    <Link
      href={`/cases/${c.slug}`}
      className="group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-surface outline-none focus-visible:ring-2 focus-visible:ring-foreground"
    >
      <div aria-hidden className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none">
        {c.thumbnailUrl ? (
          <ReelThumbnail key={c.thumbnailUrl} url={c.thumbnailUrl} category={c.category} eager={eager} highPriority={highPriority} />
        ) : (
          <div className="h-full w-full" style={{ background: `linear-gradient(160deg, ${color}55, ${color}18)` }} />
        )}
      </div>
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0d1226]/90 via-[#0d1226]/25 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-3.5 text-[#f6f1e7]">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold">
          <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: color }} />
          {label}
          {latest && <span className="ml-auto rounded-full bg-[#f6f1e7]/15 px-2 py-0.5 font-medium">{lang === "en" ? "Latest" : "최근 영상"}</span>}
        </p>
        <p className="mt-1.5 text-[15px] font-bold leading-snug break-keep [overflow-wrap:anywhere]">{c.title}</p>
        {(year || c.location) && <p className="mt-1 line-clamp-1 text-[11px] text-[#f6f1e7]/70">{[year, c.location].filter(Boolean).join(", ")}</p>}
      </div>
    </Link>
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
