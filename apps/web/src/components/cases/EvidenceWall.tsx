"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { LuChevronDown } from "react-icons/lu";
import {
  CATEGORY_COLOR,
  CATEGORY_LABEL,
  COUNTRY_LABEL,
  COUNTRY_ORDER,
  caseRoomCountry,
  caseStamp,
} from "@/lib/cases/labels";
import type { CaseListItem, Country, MediaCaseItem } from "@/lib/cases/types";
import { SheetPending } from "./SheetPending";

const PAGE = 24;
/** 벽에 붙인 사진처럼 카드마다 조금씩 다른 기울기 */
const TILT = [-1.6, 1.1, -0.6, 1.7, -1.2, 0.7, -1.8, 1.3];

function fileHref(params: URLSearchParams, slug: string) {
  const next = new URLSearchParams(params.toString());
  next.set("file", slug);
  return `/cases?${next.toString()}`;
}

const year = (iso: string | null) => (iso ? new Date(iso).getUTCFullYear() : null);

/** 관리실 고정 → 오늘 날짜로 돌아가는 미제 사건 순으로 3건 */
function recommended(items: CaseListItem[], dayIndex: number, pinnedSlugs: string[]) {
  const pinned = pinnedSlugs.map((slug) => items.find((i) => i.slug === slug)).filter((i): i is CaseListItem => !!i).slice(0, 3);
  const rest = items.filter((i) => !pinned.includes(i));
  const pool = rest.filter((i) => i.status === "UNSOLVED");
  const source = pool.length >= 3 - pinned.length ? pool : rest;
  const need = 3 - pinned.length;
  const filled = source.length <= need ? source : Array.from({ length: need }, (_, k) => source[(dayIndex * 3 + k) % source.length]);
  return [...pinned, ...filled];
}

/** 사진이 없는 사건: 줄 친 기록 카드에 일어난 해를 크게 (사건 종류 색은 작은 점으로만) */
function NoPhoto({ item }: { item: CaseListItem }) {
  const y = year(item.occurredAt);
  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#e9e3d7] p-3 [background-image:repeating-linear-gradient(180deg,transparent_0_17px,rgb(120_108_90/0.13)_17px_18px)]">
      <span className="flex items-start gap-1.5 pr-16 text-[11px] font-semibold leading-4 text-[#7a7062]">
        <span aria-hidden className="mt-[5px] size-1.5 shrink-0 rounded-full" style={{ backgroundColor: CATEGORY_COLOR[item.category] }} />
        {item.location ?? "기록"}
      </span>
      <span className="text-[clamp(2rem,6vw,2.75rem)] font-black leading-none tracking-[-0.05em] text-[#bdb29f]">{y ?? "—"}</span>
    </div>
  );
}

function Photo({ item, eager }: { item: CaseListItem; eager: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!item.thumbnailUrl || failed) return <NoPhoto item={item} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={item.thumbnailUrl} alt="" loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} className="h-full w-full object-cover" />;
}

/** 증거 사진 한 장: 압정, 상태 도장, 마우스를 올리면 요약 */
function EvidenceCard({ item, href, tilt, eager, size = "md" }: { item: CaseListItem; href: string; tilt: number; eager: boolean; size?: "md" | "lg" }) {
  const stamp = caseStamp(item);
  const y = year(item.occurredAt);
  return (
    <Link href={href} scroll={false} className="group relative block outline-none" style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}>
      <span aria-hidden className="absolute -top-1.5 left-1/2 z-20 size-3.5 -translate-x-1/2 rounded-full shadow-[0_2px_3px_rgb(0_0_0/0.4)] ring-2 ring-black/10" style={{ backgroundColor: CATEGORY_COLOR[item.category] }} />
      <span className="block rotate-[var(--tilt)] rounded-[3px] bg-[#f3eee4] p-2 pb-3 shadow-[0_14px_28px_-14px_rgb(5_8_20/0.7)] transition-[transform,box-shadow] duration-300 ease-out group-hover:-translate-y-1.5 group-hover:rotate-0 group-hover:shadow-[0_24px_40px_-16px_rgb(5_8_20/0.75)] group-focus-visible:ring-2 group-focus-visible:ring-[#e3b04f] motion-reduce:rotate-0 motion-reduce:transition-none">
        <span className={`relative block overflow-hidden bg-[#d9d2c4] ${size === "lg" ? "aspect-[16/10]" : "aspect-[4/3]"}`}>
          <Photo item={item} eager={eager} />
          {/* 상태 도장 */}
          <span
            className="absolute right-2 top-2 rotate-[8deg] rounded-[3px] border-2 bg-[#f3eee4]/85 px-1.5 py-0.5 text-[11px] font-black tracking-wide"
            style={{ color: stamp.color, borderColor: stamp.color }}
          >
            {stamp.label}
          </span>
          {/* 마우스를 올리면 요약 */}
          <span className="absolute inset-0 hidden items-end bg-gradient-to-t from-[#0c1022]/90 via-[#0c1022]/55 to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:flex">
            <span className="line-clamp-4 text-xs leading-5 text-white/90">{item.summary}</span>
          </span>
        </span>
        <span className={`mt-2.5 block px-1 font-bold leading-snug tracking-tight text-[#1d1a15] break-keep ${size === "lg" ? "text-lg sm:text-xl" : "line-clamp-2 text-[15px]"}`}>{item.title}</span>
        <span className="mt-1 flex gap-2 px-1 text-[11px] text-[#6b6358]">
          <span>{CATEGORY_LABEL[item.category]}</span>
          {y && <span>{y}</span>}
          <span className="truncate">{COUNTRY_LABEL[caseRoomCountry(item.country)]}</span>
        </span>
      </span>
      <SheetPending />
    </Link>
  );
}

type StatusFilter = "all" | "unsolved" | "closed";

export function EvidenceWall({ items, pinnedSlugs = [], mediaItems = [], filtered = false }: { items: CaseListItem[]; pinnedSlugs?: string[]; mediaItems?: MediaCaseItem[]; filtered?: boolean }) {
  const searchParams = useSearchParams();
  const [country, setCountry] = useState<Country | "all">("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [shown, setShown] = useState(PAGE);
  const [dayIndex, setDayIndex] = useState<number | null>(null);
  useEffect(() => setDayIndex(Math.floor((Date.now() + 9 * 3_600_000) / 86_400_000)), []);

  const picks = useMemo(() => {
    if (filtered || dayIndex === null) return [];
    const media = mediaItems[0];
    const base = recommended(items, dayIndex, pinnedSlugs);
    if (!media) return base;
    return [media, ...base.filter((i) => i.slug !== media.slug)].slice(0, 3);
  }, [items, dayIndex, pinnedSlugs, mediaItems, filtered]);

  const counts = useMemo(() => {
    const m = new Map<Country, number>();
    for (const i of items) m.set(caseRoomCountry(i.country), (m.get(caseRoomCountry(i.country)) ?? 0) + 1);
    return m;
  }, [items]);
  const unsolved = items.filter((i) => i.status === "UNSOLVED").length;

  const visible = items.filter(
    (i) =>
      (country === "all" || caseRoomCountry(i.country) === country) &&
      (status === "all" || (status === "unsolved" ? i.status === "UNSOLVED" : i.status !== "UNSOLVED")),
  );
  useEffect(() => setShown(PAGE), [country, status]);

  const chip = (on: boolean) =>
    `inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm transition-colors ${on ? "bg-foreground font-semibold text-background" : "text-muted hover:text-foreground"}`;

  return (
    <div>
      {picks.length > 0 && (
        <section aria-labelledby="picks-title" className="mb-20">
          <h2 id="picks-title" className="text-2xl font-bold tracking-tight md:text-3xl">오늘 펼쳐 볼 사건</h2>
          <p className="mt-1.5 text-sm text-muted">{mediaItems[0] ? `「${mediaItems[0].media[0]?.title}」로 알려진 사건부터 꺼내 두었어요.` : "날마다 미제 사건을 먼저 골라 꺼내 둡니다."}</p>
          <ul className="-mx-6 mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-6 pb-4 pt-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
            {picks.map((item, i) => (
              <li key={item.slug} className="w-[72%] shrink-0 snap-center sm:w-auto">
                <EvidenceCard item={item} href={fileHref(searchParams, item.slug)} tilt={[-1.2, 1.4, -0.8][i]} eager />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="wall-title">
        <div className="flex flex-col gap-1">
          <h2 id="wall-title" className="text-2xl font-bold tracking-tight md:text-3xl">{filtered ? "찾은 사건" : "사건 기록 벽"}</h2>
          <p className="text-sm text-muted">기록된 사건 {items.length}건, 그중 미제 {unsolved}건. 사진을 눌러 사건 파일을 펼쳐 보세요.</p>
        </div>

        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label="나라" className="-mx-6 flex gap-1 overflow-x-auto px-6 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
            <span className="inline-flex gap-1 rounded-full bg-surface p-1">
              <button type="button" aria-pressed={country === "all"} onClick={() => setCountry("all")} className={chip(country === "all")}>
                전체 <span className="tabular-nums opacity-60">{items.length}</span>
              </button>
              {COUNTRY_ORDER.filter((c) => counts.get(c)).map((c) => (
                <button key={c} type="button" aria-pressed={country === c} onClick={() => setCountry(c)} className={chip(country === c)}>
                  {COUNTRY_LABEL[c]} <span className="tabular-nums opacity-60">{counts.get(c)}</span>
                </button>
              ))}
            </span>
          </div>
          <div role="group" aria-label="상태" className="inline-flex w-fit gap-1 rounded-full bg-surface p-1">
            {(
              [
                ["all", "모두"],
                ["unsolved", "미제"],
                ["closed", "끝난 사건"],
              ] as const
            ).map(([k, label]) => (
              <button key={k} type="button" aria-pressed={status === k} onClick={() => setStatus(k)} className={chip(status === k)}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="mt-10 rounded-2xl bg-surface px-6 py-12 text-center text-sm text-muted">이 조건에 맞는 사건이 없어요. 다른 나라나 상태를 골라 보세요.</p>
        ) : (
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
            {visible.slice(0, shown).map((item, i) => (
              <li key={item.id}>
                <EvidenceCard item={item} href={fileHref(searchParams, item.slug)} tilt={TILT[i % TILT.length]} eager={i < 8} />
              </li>
            ))}
          </ul>
        )}

        {visible.length > shown && (
          <div className="mt-12 flex justify-center">
            <button
              type="button"
              onClick={() => setShown((n) => n + PAGE)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface px-5 text-sm font-semibold transition-colors hover:bg-foreground hover:text-background"
            >
              사건 {Math.min(PAGE, visible.length - shown)}건 더 붙이기
              <LuChevronDown aria-hidden className="size-4" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
