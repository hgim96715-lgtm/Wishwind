"use client";

import { useState } from "react";
import type { InstagramPostRow } from "@/lib/admin/types";

type Filter = "ALL" | "REEL" | "FEED" | "STORY";
const labels: Record<Exclude<Filter, "ALL">, string> = { REEL: "릴스", FEED: "게시물", STORY: "스토리" };

export function InstagramReachList({ posts }: { posts: InstagramPostRow[] }) {
  const [filter, setFilter] = useState<Filter>("ALL");
  const [visible, setVisible] = useState(5);
  const filtered = posts.filter((post) => filter === "ALL" || post.kind === filter);
  const maxReach = Math.max(1, ...filtered.map((post) => post.reach));
  const filters: { value: Filter; label: string }[] = [{ value: "ALL", label: "전체" }, { value: "REEL", label: "릴스" }, { value: "FEED", label: "게시물" }, { value: "STORY", label: "스토리" }];
  return <div className="mt-3"><div className="flex flex-wrap gap-2" aria-label="게시물 종류 선택">{filters.map(({ value, label }) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => { setFilter(value); setVisible(5); }} className={`rounded-full border px-4 py-2 text-sm font-semibold ${filter === value ? "border-jade-ink bg-jade-ink/15 text-jade-ink" : "border-line text-muted hover:text-foreground"}`}>{label} <span className="ml-1 tabular-nums">{value === "ALL" ? posts.length : posts.filter((post) => post.kind === value).length}</span></button>)}</div>
    {!filtered.length ? <p className="mt-4 text-sm text-muted">최근 30일에 해당하는 기록이 없습니다.</p> : <ul className="mt-3 space-y-2">{filtered.slice(0, visible).map((p) => <li key={p.id} className="rounded-xl border border-line bg-surface p-3 text-sm"><div className="flex items-start justify-between gap-3"><span className="min-w-0"><span className="mr-2 text-xs tabular-nums text-muted">{p.postedOn.slice(5)} · {labels[p.kind]}</span>{p.title}</span><strong className="shrink-0 tabular-nums">{p.reach.toLocaleString("ko-KR")}명</strong></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-line/60"><div className="h-full rounded-full bg-jade-deep" style={{ width: `${p.reach / maxReach * 100}%` }} /></div></li>)}</ul>}
    {visible < filtered.length && <button type="button" onClick={() => setVisible((current) => current + 5)} className="mt-3 w-full rounded-lg border border-line px-4 py-2 text-sm font-semibold">더 보기 · {visible}/{filtered.length}</button>}
    {visible > 5 && visible >= filtered.length && <button type="button" onClick={() => setVisible(5)} className="mt-3 w-full rounded-lg border border-line px-4 py-2 text-sm font-semibold">접기</button>}
  </div>;
}
