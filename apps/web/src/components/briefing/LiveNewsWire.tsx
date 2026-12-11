"use client";

import { useEffect, useState } from "react";
import type { Briefing, BriefingKind } from "@/lib/briefing/api";
import type { BoardItem } from "@/components/briefing/DepartureBoard";
import { MoreToggle } from "@/components/briefing/MoreToggle";
import { useLocale } from "@/i18n/client";

const KIND: Record<BriefingKind, { label: string; en: string; color: string; tab: string }> = {
  NOTICE: { label: "공지", en: "Notice", color: "#4f78a8", tab: "NOTICE" },
  NEWS: { label: "새 소식", en: "News", color: "#3f8f84", tab: "NEWS" },
  CASE_UPDATE: { label: "사건 변경", en: "Case update", color: "#c46a4b", tab: "UPDATE" },
  OPINION: { label: "사람들의 생각", en: "Voices", color: "#8a5f8f", tab: "VOICES" },
};

const timeFmt = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const formatTime = (iso: string | null) => (iso ? timeFmt.format(new Date(iso)) : "--:--");
const BOARD_MAX = 10;
// API가 아직 board를 주지 않는 경우(배포 순서·캐시)에도 페이지가 깨지지 않도록

/** 새 소식과 브리핑 글을 최근 순으로 섞어 안내판에 올릴 10개를 고름 */
function newsItem(n: Briefing["news"][number], en = false): BoardItem {
  return {
    id: `news-${n.id}`,
    time: formatTime(n.publishedAt),
    kind: en ? KIND.NEWS.en : KIND.NEWS.label,
    kindColor: KIND.NEWS.color,
    // 영어 화면은 기사 원제목(번역 전)을 보여 줌
    title: en ? n.title : n.titleKo ?? n.title,
    region: n.region,
    source: n.publisher,
    href: n.url,
    external: true,
  };
}

function boardItems(data: Pick<Briefing, "news" | "posts">, en = false): BoardItem[] {
  const news = data.news.map((n) => ({ at: n.publishedAt, item: newsItem(n, en) }));
  const posts = data.posts.map((p) => ({
    at: p.publishedAt,
    item: {
      id: `post-${p.id}`,
      time: formatTime(p.publishedAt),
      kind: en ? KIND[p.kind].en : KIND[p.kind].label,
      kindColor: KIND[p.kind].color,
      title: p.title,
      region: "",
      source: en ? "Wind Briefing" : "바람 브리핑",
      href: p.case ? `/cases/${p.case.slug}` : `#post-${p.id}`,
      external: false,
    },
  }));
  return [...news, ...posts]
    .sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""))
    .slice(0, BOARD_MAX)
    .map((x) => x.item);
}


const WIRE_COUNTRY: Record<string, string> = { KR: "한국", US: "미국", GB: "영국", JP: "일본", CN: "기타", OTHER: "기타" };
const WIRE_COUNTRY_EN: Record<string, string> = { KR: "South Korea", US: "United States", GB: "United Kingdom", JP: "Japan", CN: "Other", OTHER: "Other" };
const wireCountry = (r: string, en: boolean) => (en ? WIRE_COUNTRY_EN : WIRE_COUNTRY)[r] ?? r;

const VISIBLE = 3;
const ext = (it: BoardItem) => (it.external ? { target: "_blank", rel: "noreferrer noopener" } : {});

function WireRow({ it, en }: { it: BoardItem; en: boolean }) {
  return (
    <li className="pv2-wire__row border-b border-line last:border-b-0">
      <a href={it.href} {...ext(it)} className="group grid grid-cols-[3rem_minmax(0,1fr)] gap-3 px-6 py-4 transition-colors hover:bg-background/50 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:px-8">
        <span className="pv2-wire__time pt-0.5 text-sm tabular-nums text-subtle">{it.time}</span>
        <span className="min-w-0">
          <span className="block font-semibold leading-snug break-keep group-hover:text-brand-fg">{it.title}</span>
          <span className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-muted">
            <span style={{ color: it.kindColor }}>{it.kind}</span>
            {it.source && <span>{it.source}</span>}
            {it.region && <span>{wireCountry(it.region, en)}</span>}
          </span>
        </span>
      </a>
    </li>
  );
}

/** 오늘의 소식: 맨 위 한 건은 크게, 이어지는 소식은 시각 순 목록. 나머지 기사는 펼쳐 봄 */
function NewsWire({ items, news, en }: { items: BoardItem[]; news: Briefing["news"]; en: boolean }) {
  if (items.length === 0) return null;
  const hangul = /[가-힣]/;
  const li = en ? 0 : Math.max(0, items.findIndex((i) => hangul.test(i.title)));
  const lead = items[li];
  const koFirst = (a: BoardItem, b: BoardItem) => (en ? 0 : Number(!hangul.test(a.title)) - Number(!hangul.test(b.title)));
  const rest = items.filter((_, i) => i !== li).sort(koFirst);
  // 처음엔 세 건만 보이고, 나머지 소식과 판에 오르지 않은 기사는 '더 보기'로 펼침
  const onBoard = new Set(items.map((i) => i.href));
  const more = [...rest.slice(VISIBLE), ...news.filter((n) => !onBoard.has(n.url)).map((n) => newsItem(n, en))].sort(koFirst);
  return (
    <div className="pv2-wire min-w-0 overflow-hidden rounded-3xl bg-surface">
      <a href={lead.href} {...ext(lead)} className="pv2-wire__lead group block px-6 pb-7 pt-6 sm:px-8 sm:pt-8">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="relative flex size-2">
            <span className="absolute inset-0 animate-ping rounded-full opacity-60 motion-reduce:hidden" style={{ backgroundColor: lead.kindColor }} />
            <span className="relative size-2 rounded-full" style={{ backgroundColor: lead.kindColor }} />
          </span>
          <span className="font-semibold" style={{ color: lead.kindColor }}>{lead.kind}</span>
          <span className="tabular-nums text-subtle">{lead.time}</span>
          {lead.region && <span className="text-subtle">{wireCountry(lead.region, en)}</span>}
        </p>
        <h3 className="mt-3 font-display text-[clamp(1.25rem,3.6vw,1.7rem)] font-extrabold leading-[1.4] tracking-[-0.01em] break-keep group-hover:text-brand-fg">
          {lead.title}
        </h3>
        {lead.source && <p className="mt-3 text-sm text-muted">{lead.source}</p>}
      </a>
      {rest.length > 0 && (
        <ol className="border-t border-line">
          {rest.slice(0, VISIBLE).map((it) => <WireRow key={it.id} it={it} en={en} />)}
        </ol>
      )}
      {more.length > 0 && (
        <MoreToggle count={more.length}>
          <ol className="border-t border-line">
            {more.map((it) => <WireRow key={it.id} it={it} en={en} />)}
          </ol>
        </MoreToggle>
      )}
    </div>
  );
}


type NewsData = Pick<Briefing, "news" | "posts">;

export function LiveNewsWire({ initial }: { initial: NewsData }) {
  const en = useLocale() === "en";
  const [data, setData] = useState(initial);
  useEffect(() => {
    let controller: AbortController | null = null;
    let lastCheck = Date.now();
    const refresh = async () => {
      if (document.visibilityState !== "visible" || controller) return;
      lastCheck = Date.now();
      controller = new AbortController();
      try {
        const response = await fetch("/api/briefing/news", { cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const next: { news?: NewsData["news"] } = await response.json();
        if (Array.isArray(next.news)) setData(previous => ({ ...previous, news: next.news! }));
      } catch { /* 연결이 끊기면 기존 소식을 유지하고 다음 주기에 다시 시도 */ }
      finally { controller = null; }
    };
    const timer = window.setInterval(() => { void refresh(); }, 120_000);
    const onVisible = () => { if (document.visibilityState === "visible" && Date.now() - lastCheck >= 120_000) void refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); controller?.abort(); };
  }, []);
  // 한국어 화면: 한국어 제목이 없는 해외 기사(번역 전·번역 실패)는 빼서 일본어·영어 제목이 그대로 나오지 않게 함
  const shown = en ? data : { ...data, news: data.news.filter((n) => n.titleKo || /[가-힣]/.test(n.title)) };
  return <NewsWire items={boardItems(shown, en)} news={shown.news} en={en} />;
}
