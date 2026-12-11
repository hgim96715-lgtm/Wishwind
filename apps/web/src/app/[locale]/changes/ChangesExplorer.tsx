"use client";

import { LinkArrow } from "@/components/common/LinkArrow";

import Link from "@/i18n/Link";
import { useEffect, useMemo, useRef, useState } from "react";
import { LuCalendarHeart, LuChevronDown, LuGavel, LuLandmark, LuSearch } from "react-icons/lu";
import { RelatedDescription } from "@/components/cases/RelatedDescription";
import { CHANGE_KIND_LABEL, CHANGE_KIND_LABEL_EN, observedLabel } from "@/lib/cases/change-labels";
import { caseLabels } from "@/lib/cases/labels";
import { useLocale } from "@/i18n/client";
import type { CaseChangeWithCase, ChangeKind } from "@/lib/cases/types";

const PAGE_SIZE = 9;
const FILTERS: { value: ChangeKind | "ALL"; label: string; en: string }[] = [
  { value: "ALL", label: "전체", en: "All" },
  { value: "LAW", label: "법", en: "Laws" },
  { value: "SYSTEM", label: "제도", en: "Policies" },
  { value: "DAY", label: "기억하는 날", en: "Days of remembrance" },
];

export function ChangesExplorer({ items, initialCaseSlug, focusId }: { items: CaseChangeWithCase[]; initialCaseSlug?: string; focusId?: string }) {
  const lang = useLocale();
  const en = lang === "en";
  const [caseSlug, setCaseSlug] = useState(initialCaseSlug ?? "");
  const [kind, setKind] = useState<ChangeKind | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(() => {
    if (!focusId) return PAGE_SIZE;
    const order = [...items].filter((item) => !initialCaseSlug || item.case.slug === initialCaseSlug).sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999));
    const index = order.findIndex((item) => item.id === focusId);
    return index < 0 ? PAGE_SIZE : Math.max(PAGE_SIZE, Math.ceil((index + 1) / PAGE_SIZE) * PAGE_SIZE);
  });
  const [highlightId, setHighlightId] = useState<string | null>(null);
  useEffect(() => {
    if (!focusId) return;
    const el = document.getElementById(`change-${focusId}`);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    setHighlightId(focusId);
    let stopped = false;
    const stop = () => { stopped = true; observer.disconnect(); };
    const observer = new ResizeObserver(() => { if (!stopped) el.scrollIntoView({ block: "start", behavior: "auto" }); });
    observer.observe(document.body);
    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    events.forEach((name) => window.addEventListener(name, stop, { once: true, passive: true }));
    const timer = window.setTimeout(stop, 3000);
    const fade = window.setTimeout(() => setHighlightId(null), 4000);
    return () => { stop(); events.forEach((name) => window.removeEventListener(name, stop)); window.clearTimeout(timer); window.clearTimeout(fade); };
  }, [focusId]);
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("ko-KR");
    return items.filter((item) => (!caseSlug || item.case.slug === caseSlug) && (kind === "ALL" || item.kind === kind) &&
      (!term || [item.name, item.case.title, item.description, item.year?.toString(), item.country ? caseLabels("ko").country[item.country] : "", item.country ? caseLabels("en").country[item.country] : ""].some((value) => value?.toLocaleLowerCase("ko-KR").includes(term))))
      // 연대기로 보여 주므로 오래된 해부터, 연도 모르는 것은 맨 뒤
      .sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999));
  }, [items, kind, query, caseSlug]);

  return (
    <section className="mt-8" aria-label={en ? "Browse what cases changed" : "사건이 바꾼 것들 둘러보기"}>
      {caseSlug && <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-jade-wash px-4 py-3 text-sm"><span>{en ? `What changed after ${items.find((item) => item.case.slug === caseSlug)?.case.title ?? "this case"}` : `${items.find((item) => item.case.slug === caseSlug)?.case.title ?? "선택한 사건"}의 변화`}</span><Link href="/changes#case-changes" onClick={() => setCaseSlug("")} className="font-semibold text-jade-ink">{en ? "See all" : "모든 이야기 보기"}</Link></div>}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label htmlFor="change-search" className="sr-only">{en ? "Search changes" : "관심 있는 변화를 찾아보세요"}</label>
        <div className="relative lg:w-72 lg:shrink-0">
          <LuSearch aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input id="change-search" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setVisible(PAGE_SIZE); }} placeholder={en ? "Search by case, law or country" : "사건, 법, 나라 이름으로 검색"} className="pv2-search-input h-12 w-full rounded-full border border-line bg-surface pl-10 pr-3 text-[0.9375rem] text-foreground outline-none focus:border-foreground/40" />
        </div>
        <div className="pv2-jump lg:order-first" role="group" aria-label={en ? "Type of change" : "변화 유형 선택"}>
          {FILTERS.map((filter) => (
            <button key={filter.value} type="button" aria-pressed={kind === filter.value} onClick={() => { setKind(filter.value); setVisible(PAGE_SIZE); }} className="hv2-chip" style={filter.value !== "ALL" ? { ["--k" as string]: KIND_COLOR[filter.value] } : undefined}>
              {filter.value !== "ALL" && <span aria-hidden className="size-2 rounded-full" style={{ background: KIND_COLOR[filter.value] }} />}
              {en ? filter.en : filter.label} <small className="tabular-nums">{items.filter((item) => (!caseSlug || item.case.slug === caseSlug) && (filter.value === "ALL" || item.kind === filter.value)).length}</small>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-sm text-muted" aria-live="polite">{en ? <>{query.trim() ? "Results" : "All"}: <strong className="text-foreground">{filtered.length}</strong>, oldest first</> : <>{query.trim() ? "검색 결과" : "모두"} <strong className="text-foreground">{filtered.length}개</strong>, 오래된 해부터</>}</p>
      {filtered.length === 0 ? <div className="mt-4 rounded-2xl bg-surface px-4 py-12 text-center text-sm leading-6 text-muted">{en ? <>Nothing found.<br />Try another search or category.</> : <>찾는 이야기가 없습니다.<br />다른 검색어나 분류로 찾아보세요.</>}</div> : (
        <>
          <ChangeChronicle items={filtered.slice(0, visible)} en={en} highlightId={highlightId} />
          {visible < filtered.length && <button type="button" onClick={() => setVisible((count) => count + PAGE_SIZE)} className="hv2-cta hv2-cta--ghost mx-auto mt-8 flex">{en ? "Show more" : "이어서 보기"} <span className="text-muted">({Math.min(visible, filtered.length)} / {filtered.length})</span><LuChevronDown aria-hidden className="size-4" /></button>}
        </>
      )}
    </section>
  );
}

const KIND_COLOR: Record<ChangeKind, string> = { LAW: "#b4643f", SYSTEM: "#4f8a6c", DAY: "#b58a35" };

const KIND_ICON = { LAW: LuGavel, SYSTEM: LuLandmark, DAY: LuCalendarHeart } as const;

/**
 * 바람에 걸린 기록: 해마다 줄 하나를 걸고, 그해 생긴 변화를 집게로 집은 종이 카드로 매닮.
 * 카드는 늘 살랑이고, 스크롤(위아래·옆으로 넘기기)이 빠를수록 바람이 세게 불어 크게 흔들림 (동작 줄이기면 멈춤)
 */
function ChangeChronicle({ items, en, highlightId }: { items: CaseChangeWithCase[]; en: boolean; highlightId: string | null }) {
  // 연도가 없는 기념일은 그 사건이 일어난 해에 묶음 (사건 날짜까지 없을 때만 '연도 미상')
  const yearOf = (item: CaseChangeWithCase) => item.year ?? (item.case.occurredAt ? Number(item.case.occurredAt.slice(0, 4)) : null);
  const sorted = [...items].sort((a, b) => (yearOf(a) ?? Infinity) - (yearOf(b) ?? Infinity));
  const groups = new Map<string, CaseChangeWithCase[]>();
  for (const item of sorted) {
    const y = yearOf(item);
    const key = y ? String(y) : en ? "Year unknown" : "연도 미상";
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const root = useRef<HTMLOListElement>(null);
  const keys = items.map((i) => i.id).join(",");
  // 화면에 들어오면 한 장씩 매달림
  useEffect(() => {
    const els = [...(root.current?.querySelectorAll<HTMLElement>(".pv2-change:not([data-in])") ?? [])];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) { els.forEach((e) => e.setAttribute("data-in", "")); return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.setAttribute("data-in", ""); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [keys]);
  // 바람 세기: 스크롤 속도를 --gust로 (서서히 잦아듦)
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gust = 0, raf = 0, lastY = window.scrollY, lastX = 0, lastT = performance.now();
    const tick = () => {
      gust *= 0.9;
      el.style.setProperty("--gust", gust.toFixed(2));
      raf = Math.abs(gust) > 0.05 ? requestAnimationFrame(tick) : 0;
      if (!raf) el.style.setProperty("--gust", "0");
    };
    const push = (delta: number) => {
      const now = performance.now(), dt = Math.max(16, now - lastT);
      lastT = now;
      gust = Math.max(-9, Math.min(9, gust + (delta / dt) * 2.2));
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onScroll = (e: Event) => {
      const t = e.target;
      if (t instanceof HTMLElement && t.classList.contains("pv2-line")) { push(t.scrollLeft - lastX); lastX = t.scrollLeft; return; }
      const y = window.scrollY; push(y - lastY); lastY = y;
    };
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => { document.removeEventListener("scroll", onScroll, { capture: true }); cancelAnimationFrame(raf); };
  }, []);
  let n = 0;
  return (
    <ol ref={root} className="pv2-chron">
      {[...groups.entries()].map(([year, list]) => (
        <li key={year} className="pv2-chron__group">
          <p className="pv2-chron__year"><span>{year}</span><small>{en ? `${list.length} change${list.length > 1 ? "s" : ""}` : `${list.length}가지`}</small></p>
          <ul className="pv2-line">
            {list.map((item) => <ChangeEntry key={item.id} item={item} en={en} highlighted={item.id === highlightId} n={n++} />)}
          </ul>
        </li>
      ))}
    </ol>
  );
}

function ChangeEntry({ item, en, highlighted, n }: { item: CaseChangeWithCase; en: boolean; highlighted: boolean; n: number }) {
  const color = KIND_COLOR[item.kind];
  const Icon = KIND_ICON[item.kind];
  const day = item.kind === "DAY" && item.observedOn ? item.observedOn.split("-").map(Number) : null;
  const meta = [item.country ? caseLabels(en ? "en" : "ko").country[item.country] : null, observedLabel(item.observedOn, en ? "en" : "ko")].filter(Boolean);
  return (
    <li id={`change-${item.id}`} className="pv2-change scroll-mt-28" data-hl={highlighted || undefined} style={{ ["--k" as string]: color, ["--d" as string]: [1, -0.8, 0.6, -1.1][n % 4], ["--delay" as string]: `${(n % 5) * -0.7}s` }}>
      <span aria-hidden className="pv2-change__pin" />
      <div className="pv2-change__paper pv2-card">
      <div className="pv2-change__head">
        <span className="pv2-change__badge"><Icon aria-hidden /> {en ? CHANGE_KIND_LABEL_EN[item.kind] : CHANGE_KIND_LABEL[item.kind] === "기념일" ? "기억하는 날" : CHANGE_KIND_LABEL[item.kind]}</span>
        {meta.map((m) => <span key={m} className="text-xs text-subtle">{m}</span>)}
        {day && day.length === 2 && (
          <span className="pv2-change__cal" aria-hidden>
            <small>{en ? new Date(2000, day[0] - 1, 1).toLocaleString("en", { month: "short" }) : `${day[0]}월`}</small>
            <b>{day[1]}</b>
          </span>
        )}
      </div>
      <h3 className="pv2-change__name">{item.name}</h3>
      <p className="mt-1.5 text-sm text-muted">
        {en && "Came out of "}
        <Link href={`/cases/${item.case.slug}`} className="pv2-change__case">{item.case.title}</Link>
        {!en && "에서 비롯됐어요"}
      </p>
      <div className="max-w-xl"><RelatedDescription text={item.description} /></div>
      <a href={item.sourceUrl} target="_blank" rel="noreferrer noopener" className="mt-3 inline-flex items-center gap-1 text-xs text-subtle hover:text-foreground">{en ? "Source" : "출처"} {item.sourceTitle} <LinkArrow direction="external" /></a>
      </div>
    </li>
  );
}
