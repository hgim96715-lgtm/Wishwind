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

/** 한 번에 꺼내는 서류 수 (사건이 500건 넘어도 가볍게) */
const PAGE = 16;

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

const TAB: Partial<Record<Country, string>> = { KR: "#c67b5c", US: "#7f99b2", JP: "#d3a654", GB: "#76a487" };

/**
 * 서류철 한 장: 탭에 일어난 해·나라, 안쪽 종이에 상태 도장·종류·요약, 앞 덮개에 제목.
 * 화면 가운데로 오거나(휴대폰) 마우스를 올리면 종이가 살짝 빠져나옴
 */
function EvidenceCard({ item, href, eager, big = false, no }: { item: CaseListItem; href: string; eager: boolean; big?: boolean; no?: number }) {
  const { t, locale } = useT();
  const L = caseLabels(locale);
  const stamp = caseStamp(item, locale);
  const y = year(item.occurredAt);
  const country = caseRoomCountry(item.country);
  return (
    <Link
      href={href}
      scroll={false}
      className={`hv2-folder pv2-folder${big ? " pv2-folder--pick" : ""}`}
      style={{ ["--tab" as string]: TAB[country] ?? "#b9975b" }}
      onPointerDown={(e) => e.currentTarget.setAttribute("data-focus", "")}
    >
      {big && <span aria-hidden className="pv2-folder__tape" />}
      <span className="hv2-folder__tab">
        {no != null && <span className="pv2-fileno">No.{String(no).padStart(3, "0")}</span>}
        <span>{y ?? t.cases.yearUnknown}</span>
        <span aria-hidden>·</span>
        <span>{L.country[country]}</span>
        <span className="pv2-badge" style={{ color: stamp.color }}>{stamp.label}</span>
      </span>
      <span className="hv2-folder__body">
        <span className="hv2-folder__paper">
          {item.thumbnailUrl && <Thumb src={item.thumbnailUrl} eager={eager} />}
          <span className="hv2-stamp" style={{ color: stamp.color }}>{stamp.label}</span>
          <span className="flex items-center gap-1.5 text-[0.68rem] font-semibold text-[color:var(--ink-faint)]">
            <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: CATEGORY_COLOR[item.category] }} />
            {L.category[item.category]}
          </span>
          <span className="hv2-folder__sum">{item.summary}</span>
        </span>
        <span className="hv2-folder__front">
          <span className="hv2-folder__title">{item.title}</span>
          <span className="hv2-folder__meta line-clamp-1">{item.location ?? L.country[country]}</span>
        </span>
      </span>
      <SheetPending />
    </Link>
  );
}

/** 종이에 클립으로 끼운 작은 사진 (불러오지 못하면 숨김) */
function Thumb({ src, eager }: { src: string; eager: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} className="pv2-folder__photo" />;
}

/** 휴대폰: 화면 가운데 띠에 들어온 서류철만 종이를 빼냄 */
function useFolderFocus(dep: unknown) {
  useEffect(() => {
    if (!window.matchMedia("(hover: none)").matches) return;
    const els = [...document.querySelectorAll<HTMLElement>(".pv2-cabinet .hv2-folder")];
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.toggleAttribute("data-focus", e.isIntersecting);
    }, { rootMargin: "-42% 0px -42% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [dep]);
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
  /** 서류 번호: 가장 먼저 기록된 사건이 001 (목록은 최근 기록 순) */
  const fileNo = useMemo(() => new Map(items.map((i, k) => [i.slug, items.length - k])), [items]);

  const visible = items.filter(
    (i) =>
      (country === "all" || caseRoomCountry(i.country) === country) &&
      (status === "all" || (status === "unsolved" ? i.status === "UNSOLVED" : i.status !== "UNSOLVED")),
  );
  useEffect(() => setShown(PAGE), [country, status]);
  useFolderFocus(`${country}|${status}|${shown}|${picks.length}`);


  return (
    <div>
      {picks.length > 0 && (
        <section aria-labelledby="picks-title" className="mb-16">
          <p className="hv2-eyebrow">Today&apos;s files</p>
          <h2 id="picks-title" className="pv2-h2">{c$.picksTitle}</h2>
          <p className="pv2-sub">{mediaItems[0] ? c$.picksFromMedia(mediaItems[0].media[0]?.title ?? "") : c$.picksDaily}</p>
          <ul className="pv2-cabinet pv2-cabinet--picks">
            {picks.map((item) => (
              <li key={item.slug} className="min-w-0">
                <EvidenceCard item={item} href={fileHref(searchParams, item.slug)} eager big no={fileNo.get(item.slug)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="wall-title">
        <div className="flex flex-col gap-1">
          <p className="hv2-eyebrow">The cabinet</p>
          <h2 id="wall-title" className="pv2-h2">{filtered ? c$.found : c$.allRecords}</h2>
          <p className="pv2-sub">{c$.recordsLead(items.length, unsolved)}</p>
        </div>

        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label={c$.countryGroup} className="pv2-jump pv2-drawers">
            <span className="contents">
              <button type="button" aria-pressed={country === "all"} onClick={() => setCountry("all")} className="hv2-chip">
                {c$.all} <small className="tabular-nums">{items.length}</small>
              </button>
              {COUNTRY_ORDER.filter((c) => counts.get(c)).map((c) => (
                <button key={c} type="button" aria-pressed={country === c} onClick={() => setCountry(c)} className="hv2-chip">
                  {L.country[c]} <small className="tabular-nums">{counts.get(c)}</small>
                </button>
              ))}
            </span>
          </div>
          <div role="group" aria-label={c$.statusGroup} className="pv2-status">
            {(
              [
                ["all", c$.any],
                ["unsolved", c$.unsolved],
                ["closed", c$.closed],
              ] as const
            ).map(([k, label]) => (
              <button key={k} type="button" aria-pressed={status === k} onClick={() => setStatus(k)} className="pv2-status__b">
                {label}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="mt-10 rounded-2xl bg-surface px-6 py-12 text-center text-sm text-muted">{c$.wallEmpty}</p>
        ) : (
          <ul className="pv2-cabinet">
            {visible.slice(0, shown).map((item, i) => (
              <li key={item.id} className="min-w-0">
                <EvidenceCard item={item} href={fileHref(searchParams, item.slug)} eager={i < 8} no={fileNo.get(item.slug)} />
              </li>
            ))}
          </ul>
        )}

        {visible.length > shown && (
          <div className="mt-12 flex justify-center">
            <button
              type="button"
              onClick={() => setShown((n) => n + PAGE)}
              className="hv2-cta hv2-cta--ghost"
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
