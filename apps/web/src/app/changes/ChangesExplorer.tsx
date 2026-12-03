"use client";

import { LinkArrow } from "@/components/common/LinkArrow";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LuArrowRight, LuChevronDown, LuSearch } from "react-icons/lu";
import { RelatedDescription } from "@/components/cases/RelatedDescription";
import { CHANGE_KIND_LABEL, observedLabel } from "@/lib/cases/change-labels";
import { COUNTRY_LABEL } from "@/lib/cases/labels";
import type { CaseChangeWithCase, ChangeKind } from "@/lib/cases/types";

const PAGE_SIZE = 9;
const FILTERS: { value: ChangeKind | "ALL"; label: string }[] = [
  { value: "ALL", label: "전체" },
  { value: "LAW", label: "법" },
  { value: "SYSTEM", label: "제도" },
  { value: "DAY", label: "기억하는 날" },
];

export function ChangesExplorer({ items, initialCaseSlug }: { items: CaseChangeWithCase[]; initialCaseSlug?: string }) {
  const [caseSlug, setCaseSlug] = useState(initialCaseSlug ?? "");
  const [kind, setKind] = useState<ChangeKind | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("ko-KR");
    return items.filter((item) => (!caseSlug || item.case.slug === caseSlug) && (kind === "ALL" || item.kind === kind) &&
      (!term || [item.name, item.case.title, item.description, item.year?.toString(), item.country ? COUNTRY_LABEL[item.country] : ""].some((value) => value?.toLocaleLowerCase("ko-KR").includes(term))));
  }, [items, kind, query, caseSlug]);

  return (
    <section className="mt-8" aria-label="사건이 바꾼 것들 둘러보기">
      {caseSlug && <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-jade/30 bg-jade/5 px-4 py-3 text-sm"><span>{items.find((item) => item.case.slug === caseSlug)?.case.title ?? "선택한 사건"}의 변화</span><Link href="/changes#case-changes" onClick={() => setCaseSlug("")} className="font-semibold text-jade-ink underline underline-offset-4">모든 이야기 보기</Link></div>}
      <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <label htmlFor="change-search" className="text-sm font-semibold">관심 있는 변화를 찾아보세요</label>
        <div className="relative mt-3">
          <LuSearch aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input id="change-search" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setVisible(PAGE_SIZE); }} placeholder="사건, 법, 나라 이름으로 검색" className="h-11 w-full rounded-lg border border-line bg-background pl-10 pr-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-jade" />
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="변화 유형 선택">
          {FILTERS.map((filter) => (
            <button key={filter.value} type="button" aria-pressed={kind === filter.value} onClick={() => { setKind(filter.value); setVisible(PAGE_SIZE); }} className={`rounded-full border px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jade ${kind === filter.value ? "border-jade bg-jade/15 text-jade-ink" : "border-line bg-background text-muted hover:text-foreground"}`}>
              {filter.label} <span className="ml-1 tabular-nums text-xs">{items.filter((item) => (!caseSlug || item.case.slug === caseSlug) && (filter.value === "ALL" || item.kind === filter.value)).length}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-7 text-sm text-muted" aria-live="polite">{query.trim() ? "검색 결과" : "살펴볼 이야기"} <strong className="text-foreground">{filtered.length}개</strong></p>
      {filtered.length === 0 ? <div className="mt-4 rounded-xl border border-dashed border-line px-4 py-12 text-center text-sm leading-6 text-muted">찾는 이야기가 없습니다.<br />다른 검색어나 분류로 찾아보세요.</div> : (
        <>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {filtered.slice(0, visible).map((item) => <ChangeCard key={item.id} item={item} />)}
          </ul>
          {visible < filtered.length && <button type="button" onClick={() => setVisible((count) => count + PAGE_SIZE)} className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface text-sm font-semibold text-foreground hover:border-jade/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jade">더 보기 <span className="text-muted">({Math.min(visible, filtered.length)} / {filtered.length})</span><LuChevronDown aria-hidden className="size-4" /></button>}
        </>
      )}
    </section>
  );
}

function ChangeCard({ item }: { item: CaseChangeWithCase }) {
  const meta = [item.year ? `${item.year}년` : null, item.country ? COUNTRY_LABEL[item.country] : null, observedLabel(item.observedOn)].filter(Boolean);
  return (
    <li className="min-w-0 rounded-xl border border-line bg-surface p-4 sm:p-5">
      <article className="flex h-full flex-col">
        <div className="flex flex-wrap items-center gap-2 text-xs"><span className="rounded-full bg-jade/15 px-2.5 py-1 font-medium text-jade-ink">{CHANGE_KIND_LABEL[item.kind]}</span>{meta.length > 0 && <span className="text-muted">{meta.join(" · ")}</span>}</div>
        <p className="mt-4 text-xs font-medium leading-5 text-muted">{item.case.title}</p>
        <h2 className="mt-1 break-words text-base font-semibold leading-6 [overflow-wrap:anywhere]">{item.name}</h2>
        <RelatedDescription text={item.description} />
        <details className="group mt-2 text-sm">
          <summary className="inline-flex min-h-9 cursor-pointer items-center gap-1 font-medium text-jade-ink hover:underline"><span className="group-open:hidden">출처 보기</span><span className="hidden group-open:inline">출처 접기</span> <LuChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" /></summary>
          <a href={item.sourceUrl} target="_blank" rel="noreferrer noopener" className="mt-1 block break-words text-xs leading-5 text-muted underline underline-offset-2 hover:text-foreground">{item.sourceTitle} <LinkArrow direction="external" /></a>
        </details>
        <Link href={`/cases/${item.case.slug}`} className="mt-auto inline-flex min-h-10 items-center gap-1.5 pt-3 text-sm font-semibold text-jade-ink hover:underline">사건 보기 <LuArrowRight aria-hidden className="size-4" /></Link>
      </article>
    </li>
  );
}
