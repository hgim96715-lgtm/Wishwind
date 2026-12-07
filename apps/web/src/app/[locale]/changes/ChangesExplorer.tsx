"use client";

import { LinkArrow } from "@/components/common/LinkArrow";

import Link from "@/i18n/Link";
import { useEffect, useMemo, useState } from "react";
import { LuChevronDown, LuSearch } from "react-icons/lu";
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
  // 홈의 기념일 줄처럼 특정 항목을 가리키고 들어오면, 그 항목이 보일 만큼 펼쳐 두고 그 자리로 이동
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
    // 위쪽(카드뉴스 등)이 뒤늦게 채워지며 길어지면 항목이 밀려 내려가므로, 3초 동안 높이가 변할 때마다 다시 맞춤 (사용자가 직접 움직이면 그만둠)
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
          <input id="change-search" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setVisible(PAGE_SIZE); }} placeholder={en ? "Search by case, law or country" : "사건, 법, 나라 이름으로 검색"} className="h-11 w-full rounded-full border border-line bg-surface pl-10 pr-3 text-[0.9375rem] text-foreground outline-none focus:border-foreground/40" />
        </div>
        <div className="inline-flex w-fit flex-wrap gap-1 rounded-full bg-surface p-1 lg:order-first" role="group" aria-label={en ? "Type of change" : "변화 유형 선택"}>
          {FILTERS.map((filter) => (
            <button key={filter.value} type="button" aria-pressed={kind === filter.value} onClick={() => { setKind(filter.value); setVisible(PAGE_SIZE); }} className={`rounded-full px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground ${kind === filter.value ? "bg-foreground font-semibold text-background" : "text-muted hover:text-foreground"}`}>
              {en ? filter.en : filter.label} <span className="ml-1 tabular-nums text-xs">{items.filter((item) => (!caseSlug || item.case.slug === caseSlug) && (filter.value === "ALL" || item.kind === filter.value)).length}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-sm text-muted" aria-live="polite">{en ? <>{query.trim() ? "Results" : "All"}: <strong className="text-foreground">{filtered.length}</strong>, oldest first</> : <>{query.trim() ? "검색 결과" : "모두"} <strong className="text-foreground">{filtered.length}개</strong>, 오래된 해부터</>}</p>
      {filtered.length === 0 ? <div className="mt-4 rounded-2xl bg-surface px-4 py-12 text-center text-sm leading-6 text-muted">{en ? <>Nothing found.<br />Try another search or category.</> : <>찾는 이야기가 없습니다.<br />다른 검색어나 분류로 찾아보세요.</>}</div> : (
        <>
          <ChangeChronicle items={filtered.slice(0, visible)} en={en} highlightId={highlightId} />
          {visible < filtered.length && <button type="button" onClick={() => setVisible((count) => count + PAGE_SIZE)} className="mx-auto mt-8 flex min-h-11 items-center justify-center gap-2 rounded-full bg-surface px-5 text-sm font-semibold text-foreground transition-colors hover:bg-foreground hover:text-background">{en ? "Show more" : "이어서 보기"} <span className="text-muted">({Math.min(visible, filtered.length)} / {filtered.length})</span><LuChevronDown aria-hidden className="size-4" /></button>}
        </>
      )}
    </section>
  );
}

const KIND_COLOR: Record<ChangeKind, string> = { LAW: "#b4643f", SYSTEM: "#4f8a6c", DAY: "#b58a35" };

/** 연대기: 해마다 한 칸, 왼쪽에 연도를 크게 세우고 오른쪽 선 위에 그해 생긴 변화를 이어 적음 */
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
  return (
    <ol className="mt-8">
      {[...groups.entries()].map(([year, list]) => (
        <li key={year} className="grid grid-cols-[4.25rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-x-8">
          <p className="sticky top-20 self-start pt-0.5 font-display text-[1.6rem] font-extrabold leading-none tabular-nums text-foreground/85 sm:text-[2.2rem]">{year}</p>
          <ul className="space-y-9 border-l border-line pb-12 pl-6 sm:pl-8">
            {list.map((item) => <ChangeEntry key={item.id} item={item} en={en} highlighted={item.id === highlightId} />)}
          </ul>
        </li>
      ))}
    </ol>
  );
}

function ChangeEntry({ item, en, highlighted }: { item: CaseChangeWithCase; en: boolean; highlighted: boolean }) {
  const color = KIND_COLOR[item.kind];
  const meta = [item.country ? caseLabels(en ? "en" : "ko").country[item.country] : null, observedLabel(item.observedOn, en ? "en" : "ko")].filter(Boolean);
  return (
    <li id={`change-${item.id}`} className={`relative scroll-mt-28 rounded-xl transition-colors duration-700 ${highlighted ? "bg-jade-wash/70 ring-8 ring-jade-wash/70" : ""}`}>
      <span aria-hidden className="absolute -left-[1.86rem] top-1.5 size-3 rounded-full border-2 border-background sm:-left-[2.36rem]" style={{ backgroundColor: color }} />
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="font-semibold" style={{ color }}>{en ? CHANGE_KIND_LABEL_EN[item.kind] : CHANGE_KIND_LABEL[item.kind] === "기념일" ? "기억하는 날" : CHANGE_KIND_LABEL[item.kind]}</span>
        {meta.map((m) => <span key={m} className="text-subtle">{m}</span>)}
      </p>
      <h3 className="mt-1.5 font-display text-xl font-extrabold leading-snug break-keep [overflow-wrap:anywhere]">{item.name}</h3>
      <p className="mt-1.5 text-sm text-muted">
        {en && "Came out of "}
        <Link href={`/cases/${item.case.slug}`} className="font-semibold text-jade-ink hover:text-foreground">{item.case.title}</Link>
        {!en && "에서 비롯됐어요"}
      </p>
      <div className="max-w-xl"><RelatedDescription text={item.description} /></div>
      <a href={item.sourceUrl} target="_blank" rel="noreferrer noopener" className="mt-2 inline-flex items-center gap-1 text-xs text-subtle hover:text-foreground">{en ? "Source" : "출처"} {item.sourceTitle} <LinkArrow direction="external" /></a>
    </li>
  );
}
