"use client";

import { useEffect, useState } from "react";

const REGION_FLAG: Record<string, string> = {
  KR: "🇰🇷", US: "🇺🇸", GB: "🇬🇧", JP: "🇯🇵", CN: "🇨🇳", OTHER: "🌐",
};
const REGION_LABEL: Record<string, string> = {
  KR: "한국", US: "미국", GB: "영국", JP: "일본", CN: "중국", OTHER: "해외",
};

function kstTime(iso: string | null) {
  if (!iso) return null;
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

function nowKst() {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
}

interface NewsItem {
  id: string;
  url: string;
  title: string;
  titleKo: string | null;
  region: string;
  publisher: string;
  publishedAt: string | null;
}

export function HomeNewsLive({ news }: { news: NewsItem[] }) {
  const [index, setIndex] = useState(0);
  const [clock, setClock] = useState(nowKst);
  const [visible, setVisible] = useState(true);

  // 시계 갱신
  useEffect(() => {
    const id = setInterval(() => setClock(nowKst()), 15_000);
    return () => clearInterval(id);
  }, []);

  // 항목 자동 순환
  useEffect(() => {
    if (news.length <= 1) return;
    const id = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIndex((i) => (i + 1) % news.length);
        setVisible(true);
      }, 300);
    }, 5_000);
    return () => clearInterval(id);
  }, [news.length]);

  if (news.length === 0) return null;
  const item = news[index];
  const headline = item.titleKo ?? item.title;

  return (
    <section className="mb-8" aria-label="새 소식">
      {/* LIVE 헤더 */}
      <div
        className="flex items-center gap-2 rounded-t-xl px-4 py-2.5"
        style={{ background: "#1a1a1a" }}
      >
        <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-white">
          <span
            className="inline-block h-2 w-2 rounded-full bg-red-500"
            style={{ animation: "pulse 1.4s ease-in-out infinite" }}
            aria-hidden
          />
          LIVE
        </span>
        <span className="text-xs font-semibold text-white/70">새 소식</span>
        <span className="ml-auto font-mono text-xs text-white/50">
          KST {clock}
        </span>
      </div>

      {/* 헤드라인 */}
      <a
        href={item.url}
        target="_blank"
        rel="noreferrer noopener"
        className="block rounded-b-xl px-4 py-4 transition-opacity hover:opacity-80"
        style={{ background: "#111111" }}
      >
        {/* 메타 */}
        <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[11px] text-white/50">
          <span className="font-semibold text-white/70">새 소식</span>
          <span>·</span>
          {item.publishedAt && (
            <>
              <span>{kstTime(item.publishedAt)}</span>
              <span>·</span>
            </>
          )}
          <span>
            {REGION_FLAG[item.region] ?? "🌐"} {REGION_LABEL[item.region] ?? "해외"}
          </span>
          <span>·</span>
          <span>{item.publisher}</span>
        </div>

        {/* 헤드라인 텍스트 */}
        <p
          className="text-lg font-bold leading-snug text-white transition-opacity duration-300"
          style={{ opacity: visible ? 1 : 0 }}
        >
          {headline}
        </p>

        {/* 도트 인디케이터 */}
        {news.length > 1 && (
          <div className="mt-3 flex gap-1.5">
            {news.map((_, i) => (
              <span
                key={i}
                className="inline-block h-1 rounded-full transition-all duration-300"
                style={{
                  width: i === index ? "16px" : "4px",
                  background: i === index ? "#ef4444" : "rgba(255,255,255,0.25)",
                }}
                aria-hidden
              />
            ))}
          </div>
        )}
      </a>
    </section>
  );
}

export function HomeNewsSkeleton() {
  return (
    <div className="mb-8" aria-hidden>
      <div className="flex items-center gap-2 rounded-t-xl px-4 py-2.5" style={{ background: "#1a1a1a" }}>
        <div className="h-2 w-2 rounded-full bg-red-500/50" />
        <div className="h-3 w-20 rounded bg-white/10" />
        <div className="ml-auto h-3 w-14 rounded bg-white/10" />
      </div>
      <div className="rounded-b-xl px-4 py-4" style={{ background: "#111111" }}>
        <div className="mb-2 h-3 w-40 rounded bg-white/10" />
        <div className="h-5 w-full rounded bg-white/15" />
        <div className="mt-1 h-5 w-3/4 rounded bg-white/10" />
        <div className="mt-3 flex gap-1.5">
          {[0, 1, 2].map((i) => <span key={i} className="inline-block h-1 w-4 rounded-full bg-white/20" />)}
        </div>
      </div>
    </div>
  );
}
