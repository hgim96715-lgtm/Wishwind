"use client";

import Link from "@/i18n/Link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { LuChevronDown } from "react-icons/lu";
import {
  CATEGORY_COLOR,
  COUNTRY_ORDER,
  caseLabels,
  caseRoomCountry,
  caseStamp,
} from "@/lib/cases/labels";
import { useT } from "@/i18n/client";
import type { CaseListItem, Country, MediaCaseItem } from "@/lib/cases/types";
import { SheetPending } from "./SheetPending";

const PAGE = 24;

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

/** 왼쪽 칸: 사진이 있으면 사진, 없으면 일어난 해 */
function Side({ item, eager }: { item: CaseListItem; eager: boolean }) {
  const { t } = useT();
  const [failed, setFailed] = useState(false);
  const y = year(item.occurredAt);
  if (item.thumbnailUrl && !failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={item.thumbnailUrl} alt="" loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} className="aspect-[3/4] w-full rounded-lg object-cover" />;
  }
  return (
    <span className="flex h-full flex-col border-r border-line pr-3">
      <span className="font-display text-[1.45rem] font-extrabold leading-none tracking-[-0.03em] tabular-nums text-foreground/80 sm:text-[1.85rem]">{y ?? "—"}</span>
      <span className="mt-1 text-[0.6875rem] text-subtle">{y ? t.cases.yearUnit : t.cases.yearUnknown}</span>
    </span>
  );
}

/** 사건 기록 카드: 상태 도장·종류, 제목, 두 줄 요약, 장소 */
function EvidenceCard({ item, href, eager, big = false }: { item: CaseListItem; href: string; eager: boolean; big?: boolean }) {
  const { locale } = useT();
  const L = caseLabels(locale);
  const stamp = caseStamp(item, locale);
  return (
    <Link
      href={href}
      scroll={false}
      className="group relative flex h-full gap-4 rounded-2xl bg-surface p-4 outline-none transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-22px_rgb(5_8_20/0.7)] focus-visible:ring-2 focus-visible:ring-foreground motion-reduce:transition-none sm:p-5"
    >
      {big && <span aria-hidden className="absolute -top-2 left-6 h-4 w-14 -rotate-3 rounded-[2px] bg-[var(--tape)] opacity-80" />}
      <span className="w-16 shrink-0 sm:w-20">
        <Side item={item} eager={eager} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
          <span className="rounded-[4px] border px-1.5 py-px font-bold" style={{ color: stamp.color, borderColor: `${stamp.color}80` }}>{stamp.label}</span>
          <span className="flex items-center gap-1.5 text-muted">
            <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: CATEGORY_COLOR[item.category] }} />
            {L.category[item.category]}
          </span>
        </span>
        <span className={`mt-2 font-display font-extrabold leading-snug break-keep group-hover:text-brand-fg ${big ? "text-lg sm:text-xl" : "line-clamp-2 text-[1.125rem]"}`}>{item.title}</span>
        <span className={`mt-1.5 text-sm leading-6 text-muted ${big ? "line-clamp-3" : "line-clamp-2"}`}>{item.summary}</span>
        <span className="mt-auto flex gap-2 pt-3 text-xs text-subtle">
          <span className="truncate">{item.location ?? L.country[caseRoomCountry(item.country)]}</span>
        </span>
      </span>
      <SheetPending />
    </Link>
  );
}

type StatusFilter = "all" | "unsolved" | "closed";

export function EvidenceWall({ items, pinnedSlugs = [], mediaItems = [], filtered = false }: { items: CaseListItem[]; pinnedSlugs?: string[]; mediaItems?: MediaCaseItem[]; filtered?: boolean }) {
  const searchParams = useSearchParams();
  const { t, locale } = useT();
  const c$ = t.cases;
  const L = caseLabels(locale);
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
        <section aria-labelledby="picks-title" className="mb-16">
          <h2 id="picks-title" className="font-display text-2xl font-extrabold tracking-[-0.01em] md:text-3xl">{c$.picksTitle}</h2>
          <p className="mt-1.5 text-sm text-muted">{mediaItems[0] ? c$.picksFromMedia(mediaItems[0].media[0]?.title ?? "") : c$.picksDaily}</p>
          {/* 칸 폭을 화면 안으로 묶음(minmax(0,1fr)·min-w-0). 안 묶으면 한 줄로 자르는 장소 글이 길 때(예: 대한항공 858기) 카드가 화면 밖으로 늘어났음 */}
          <ul className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-3 lg:gap-4">
            {picks.map((item) => (
              <li key={item.slug} className="min-w-0">
                <EvidenceCard item={item} href={fileHref(searchParams, item.slug)} eager big />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="wall-title">
        <div className="flex flex-col gap-1">
          <h2 id="wall-title" className="font-display text-2xl font-extrabold tracking-[-0.01em] md:text-3xl">{filtered ? c$.found : c$.allRecords}</h2>
          <p className="text-sm text-muted">{c$.recordsLead(items.length, unsolved)}</p>
        </div>

        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label={c$.countryGroup} className="-mx-6 flex gap-1 overflow-x-auto px-6 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
            <span className="inline-flex gap-1 rounded-full bg-surface p-1">
              <button type="button" aria-pressed={country === "all"} onClick={() => setCountry("all")} className={chip(country === "all")}>
                {c$.all} <span className="tabular-nums opacity-60">{items.length}</span>
              </button>
              {COUNTRY_ORDER.filter((c) => counts.get(c)).map((c) => (
                <button key={c} type="button" aria-pressed={country === c} onClick={() => setCountry(c)} className={chip(country === c)}>
                  {L.country[c]} <span className="tabular-nums opacity-60">{counts.get(c)}</span>
                </button>
              ))}
            </span>
          </div>
          <div role="group" aria-label={c$.statusGroup} className="inline-flex w-fit gap-1 rounded-full bg-surface p-1">
            {(
              [
                ["all", c$.any],
                ["unsolved", c$.unsolved],
                ["closed", c$.closed],
              ] as const
            ).map(([k, label]) => (
              <button key={k} type="button" aria-pressed={status === k} onClick={() => setStatus(k)} className={chip(status === k)}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="mt-10 rounded-2xl bg-surface px-6 py-12 text-center text-sm text-muted">{c$.wallEmpty}</p>
        ) : (
          <ul className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2 md:gap-4">
            {visible.slice(0, shown).map((item, i) => (
              <li key={item.id} className="min-w-0">
                <EvidenceCard item={item} href={fileHref(searchParams, item.slug)} eager={i < 8} />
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
              {c$.more(Math.min(PAGE, visible.length - shown))}
              <LuChevronDown aria-hidden className="size-4" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
