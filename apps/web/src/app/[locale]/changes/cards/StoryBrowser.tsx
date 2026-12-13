"use client";

import { useMemo, useState } from "react";
import Link from "@/i18n/Link";
import { LuSearch } from "react-icons/lu";

type Item = { id: string; title: string; summary: string; count: number };
const PAGE = 24;

export function StoryBrowser({ items, en }: { items: Item[]; en: boolean }) {
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return k ? items.filter((s) => `${s.title} ${s.summary}`.toLowerCase().includes(k)) : items;
  }, [items, q]);
  return (
    <div className="mt-6">
      <label className="flex items-center gap-2 rounded-full border border-[var(--hair)] bg-[var(--card)] px-4 py-2.5">
        <LuSearch aria-hidden className="size-4 shrink-0" />
        <input value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} placeholder={en ? "Search card stories" : "카드뉴스 검색"} aria-label={en ? "Search card stories" : "카드뉴스 검색"} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </label>
      <p className="mt-3 text-xs text-[color:var(--ink-soft)]">{en ? `${list.length} stories` : `${list.length}개`}</p>
      {list.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-surface px-6 py-10 text-center text-sm text-muted">{en ? "No matching stories." : "찾는 카드뉴스가 없습니다."}</p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.slice(0, shown).map((s) => (
            <li key={s.id}>
              <Link href={`/changes/cards/${s.id}`} className="pv2-card flex h-full flex-col p-5 outline-none focus-visible:ring-2 focus-visible:ring-foreground">
                <p className="text-xs font-semibold text-jade-ink">{en ? `${s.count}-card story` : `카드뉴스 ${s.count}장`}</p>
                <h3 className="mt-1.5 font-display text-lg font-extrabold leading-snug break-keep">{s.title}</h3>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">{s.summary}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {shown < list.length && (
        <button type="button" onClick={() => setShown((n) => n + PAGE)} className="hv2-chip mx-auto mt-6 block">{en ? "Show more" : "더 보기"}</button>
      )}
    </div>
  );
}
