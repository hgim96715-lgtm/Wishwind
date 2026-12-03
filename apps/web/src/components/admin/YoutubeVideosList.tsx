"use client";

import { useState } from "react";
import { LinkArrow } from "@/components/common/LinkArrow";

type Row = Record<string, string | number>;
type Video = { id: string; snippet?: { title?: string; publishedAt?: string }; statistics?: { viewCount?: string; likeCount?: string; commentCount?: string } };
type Filter = "all" | "shorts" | "video";
const PAGE_SIZE = 5;
const metric = (value: string | number | null | undefined, unit: string) => value == null ? "제공되지 않음" : `${Number(value).toLocaleString("ko-KR", { maximumFractionDigits: 1 })}${unit}`;
const videoKind = (video: Video): Exclude<Filter, "all"> | "unknown" => !video.snippet?.title ? "unknown" : /#shorts\b/i.test(video.snippet.title) ? "shorts" : "video";

export function YoutubeVideosList({ videos, reports }: { videos: Video[]; reports: Row[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const filtered = videos.filter((video) => filter === "all" || videoKind(video) === filter);
  const select = (next: Filter) => { setFilter(next); setVisible(PAGE_SIZE); };
  const filters: { value: Filter; label: string }[] = [{ value: "all", label: "전체" }, { value: "shorts", label: "쇼츠" }, { value: "video", label: "일반 영상" }];
  return <div className="mt-4">
    <div className="flex flex-wrap items-center gap-2" aria-label="영상 유형 선택">{filters.map((item) => <button key={item.value} type="button" aria-pressed={filter === item.value} onClick={() => select(item.value)} className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${filter === item.value ? "border-jade-ink bg-jade-ink/15 text-jade-ink" : "border-line text-muted hover:text-foreground"}`}>{item.label} <span className="ml-1 tabular-nums">{item.value === "all" ? videos.length : videos.filter((video) => videoKind(video) === item.value).length}</span></button>)}</div>
    <p className="mt-3 text-xs text-muted">제목의 #shorts를 기준으로 쇼츠를 구분합니다. 제목이 없는 영상은 전체에서만 표시합니다.</p>
    {filtered.length === 0 ? <p className="mt-4 text-sm text-muted">해당하는 영상이 없습니다.</p> : <ul className="mt-4 divide-y divide-line rounded-xl border border-line">{filtered.slice(0, visible).map((video) => { const report = reports.find((row) => row.video === video.id); const kind = videoKind(video); return <li key={video.id} className="px-4 py-4"><div className="flex flex-wrap items-start gap-2"><span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted">{kind === "shorts" ? "쇼츠" : kind === "video" ? "일반 영상" : "유형 확인 불가"}</span><a className="min-w-0 flex-1 break-words font-semibold text-jade-ink" href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`} target="_blank" rel="noreferrer noopener">{video.snippet?.title ?? "제목 없음"} <LinkArrow direction="external" /></a></div><p className="mt-2 text-xs leading-5 text-muted">누적 조회 {metric(video.statistics?.viewCount, "회")} · 좋아요 {metric(video.statistics?.likeCount, "개")} · 댓글 {metric(video.statistics?.commentCount, "개")}</p><p className="mt-1 text-xs leading-5 text-muted">최근 30일 조회 {metric(report?.views, "회")} · 평균 시청 {metric(report?.averageViewDuration, "초")} · 평균 시청률 {metric(report?.averageViewPercentage, "%")}</p></li>; })}</ul>}
    {filtered.length > visible && <button type="button" onClick={() => setVisible((count) => count + PAGE_SIZE)} className="mt-3 w-full rounded-lg border border-line px-4 py-2.5 text-sm font-semibold hover:bg-background">영상 더 보기 · {Math.min(visible, filtered.length)}/{filtered.length}</button>}
    {visible > PAGE_SIZE && filtered.length <= visible && <button type="button" onClick={() => setVisible(PAGE_SIZE)} className="mt-3 w-full rounded-lg border border-line px-4 py-2.5 text-sm font-semibold hover:bg-background">접기</button>}
  </div>;
}
