"use client";


import Link from "@/i18n/Link";
import { useEffect, useRef, useState } from "react";
import { FaInstagram } from "react-icons/fa";
import { INSTAGRAM_URL } from "@/lib/site";
import { ReelCaseActions } from "@/components/home/ReelCaseActions";
import { ReelPlayButton } from "@/components/home/ReelPlay";
import { useLang } from "@/components/home/HomeLangContext";
import { CATEGORY_COLOR, CASE_STAMP, caseLabels } from "@/lib/cases/labels";
import type { CaseCategory, CaseStatus } from "@/lib/cases/types";

export interface ReelItem {
  slug: string;
  title: string;
  category: CaseCategory;
  status: CaseStatus;
  occurredAt: string | null;
  location: string | null;
  thumbnailUrl?: string | null;
  reelVideoUrl?: string | null;
  reelPosterUrl?: string | null;
  reelPermalink?: string | null;
}

/** 카테고리별 아카이브 플레이스홀더 패턴 (SVG) */
function ArchivePlaceholder({ category }: { category: CaseCategory }) {
  const color = CATEGORY_COLOR[category] ?? "#888";
  return (
    <svg viewBox="0 0 112 84" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
      <rect width="112" height="84" fill={`${color}18`} />
      {[14, 28, 42, 56, 70, 84, 98].map((x) => (
        <line key={`v${x}`} x1={x} y1="0" x2={x} y2="84" stroke={`${color}22`} strokeWidth="0.5" />
      ))}
      {[14, 28, 42, 56, 70].map((y) => (
        <line key={`h${y}`} x1="0" y1={y} x2="112" y2={y} stroke={`${color}22`} strokeWidth="0.5" />
      ))}
      {/* 중앙 아카이브 아이콘 */}
      <g transform="translate(56,42)" opacity="0.5">
        <rect x="-14" y="-10" width="28" height="22" rx="2" fill="none" stroke={color} strokeWidth="1.5" />
        <rect x="-10" y="-7" width="20" height="3" rx="1" fill={color} fillOpacity="0.6" />
        <rect x="-10" y="-1" width="14" height="2" rx="1" fill={color} fillOpacity="0.4" />
        <rect x="-10" y="4" width="10" height="2" rx="1" fill={color} fillOpacity="0.3" />
        <circle cx="8" cy="5" r="3" fill="none" stroke={color} strokeWidth="1.2" />
        <line x1="10" y1="7" x2="13" y2="10" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function ReelThumbnail({ url, category, eager, highPriority }: { url: string | null | undefined; category: CaseCategory; eager: boolean; highPriority: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) return <ArchivePlaceholder category={category} />;
  return (
    <div className="relative h-full w-full">
      <div className="absolute inset-0 bg-line/60 motion-safe:animate-pulse" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="relative h-full w-full object-cover" loading={eager ? "eager" : "lazy"} fetchPriority={highPriority ? "high" : "auto"} decoding="async" onError={() => setFailed(true)} />
    </div>
  );
}

function occurredYear(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).getFullYear().toString();
}

type InstagramReel = { id: string; title: string; videoUrl: string; thumbnailUrl: string | null; permalink: string; postedAt: string; caseSlug: string | null; caseTitle: string | null };

function InstagramVideo({ reel, lang }: { reel: InstagramReel; lang: "ko" | "en" }) {
  const video = useRef<HTMLVideoElement>(null);
  // 사용자가 확인한 릴스에 한해 운영 사이트의 공개 사건 기록을 연결한다.
  const beverly = reel.id === "18576740926077416";
  const knownCase = beverly ? { title: lang === "en" ? "Beverly Lynn Smith murder" : "베벌리 린 스미스 살인 사건", meta: lang === "en" ? "Unsolved · 1974 · Ontario, Canada" : "미제 · 1974 · 캐나다 온타리오주", url: "https://wishwind.org/cases/beverly-lynn-smith-murder" } : null;
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    setFailed(false);
    setPlaying(false);
    const el = video.current;
    if (!el) return;
    const touch = window.matchMedia("(hover: none)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (touch.matches && !reduced.matches && inView && !document.hidden) void el.play().catch(() => {});
      else if (!inView) el.pause();
    }, { threshold: .65 });
    const visibility = () => {
      if (document.hidden) el.pause();
      else if (touch.matches && !reduced.matches && inView) void el.play().catch(() => {});
    };
    observer.observe(el);
    document.addEventListener("visibilitychange", visibility);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", visibility); el.pause(); };
  }, [reel.id, reel.videoUrl]);
  const playOnHover = () => {
    if (window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) void video.current?.play().catch(() => {});
  };
  return (
    <div className="video-feature video-feature--preview">
      <div className="video-feature__preview" onPointerEnter={playOnHover} onPointerLeave={(e) => { if (e.pointerType === "mouse") video.current?.pause(); }}>
        {failed ? <a className="video-feature__error" href={reel.permalink} target="_blank" rel="noopener noreferrer">{lang === "en" ? "Watch on Instagram" : "인스타그램에서 영상 보기"}</a> : <video ref={video} src={reel.videoUrl} poster={reel.thumbnailUrl ?? undefined} muted loop playsInline controls preload="none" onError={() => setFailed(true)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} aria-label={lang === "en" ? "Instagram reel preview" : "인스타그램 릴스 미리보기"} />}
        {!failed && !playing && <button type="button" className="video-feature__play" onClick={() => void video.current?.play().catch(() => {})} aria-label={lang === "en" ? "Play video" : "영상 재생"}>▶</button>}
      </div>
      <div className="video-feature__body">
        <span className="video-feature__eyebrow">WISHWIND · INSTAGRAM REEL</span>
        <p className="video-feature__intro">{lang === "en" ? "The latest from Wishwind" : "위시윈드의 새로운 영상"}</p>
        <h3>{reel.caseTitle || knownCase?.title || reel.title}</h3>
        {knownCase && <p className="video-feature__meta">{knownCase.meta}</p>}
        {reel.caseSlug ? <Link className="video-feature__case" href={`/cases/${encodeURIComponent(reel.caseSlug)}`}>{lang === "en" ? "Explore the full record" : "사건 기록 펼쳐 보기"} <span aria-hidden>→</span></Link> : knownCase && <a className="video-feature__case" href={knownCase.url}>{lang === "en" ? "Explore the full record" : "사건 기록 펼쳐 보기"} <span aria-hidden>→</span></a>}
        {(reel.caseSlug || knownCase) && <ReelCaseActions slug={reel.caseSlug || "beverly-lynn-smith-murder"} title={reel.caseTitle || knownCase!.title} external={!reel.caseSlug} lang={lang} />}
        <div className="video-feature__channels"><a className="video-feature__social" href={reel.permalink} target="_blank" rel="noopener noreferrer" aria-label={lang === "en" ? "View reel on Instagram (opens in a new tab)" : "인스타그램에서 릴스 보기 (새 창)"}><FaInstagram aria-hidden /></a></div>
      </div>
    </div>
  );
}

export function ReelCasesDisplay({ items, titleId = "reel-cases-title" }: { items: ReelItem[]; titleId?: string }) {
  const { lang } = useLang();
  const listRef = useRef<HTMLUListElement>(null);
  const [reel, setReel] = useState<InstagramReel | null>(null);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const refresh = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/instagram-reel", { cache: "no-store", signal: controller.signal });
        if (!res.ok) return;
        const next = await res.json() as InstagramReel | null;
        if (active) setReel((prev) => next && prev?.id === next.id && prev.videoUrl === next.videoUrl ? prev : next);
      } catch { /* 기존 기록을 계속 보여 준다 */ }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 5 * 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { active = false; controller.abort(); clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, []);
  useEffect(() => {
    if (items.length === 0 && listRef.current) listRef.current.scrollLeft = 0;
  }, [items.length]);

  return (
    <section aria-labelledby={titleId} className="home-reel-section mb-16 md:mb-24">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div>
          <h2 id={titleId} className="font-display text-2xl font-extrabold tracking-[-0.01em] md:text-3xl">
            {lang === "en" ? "Cases in our videos" : "영상으로 다룬 사건"}
          </h2>
          <p className="mt-1.5 text-sm text-muted">{lang === "en" ? "Continue beyond the video, into the full story." : "영상으로 만난 사건, 그 뒤의 이야기까지."}</p>
        </div>
        <Link href="/reels" className="inline-flex min-h-9 shrink-0 items-center gap-1 self-start whitespace-nowrap rounded-full bg-surface px-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-foreground hover:text-background sm:self-auto">
          {lang === "en" ? "All videos" : "영상 모두 보기"}
        </Link>
      </div>

      {reel && <InstagramVideo key={`${reel.id}:${reel.videoUrl}`} reel={reel} lang={lang} />}
      {!reel && items[0] && (
        <div className="video-feature">
          <Link href={`/cases/${items[0].slug}`} className="video-feature__cover" aria-label={lang === "en" ? `Read ${items[0].title}` : `${items[0].title} 사건 기록 보기`}>
            {items[0].thumbnailUrl ? <ReelThumbnail url={items[0].thumbnailUrl} category={items[0].category} eager highPriority /> : <ArchivePlaceholder category={items[0].category} />}
            <span className="video-feature__cover-label">{lang === "en" ? "FROM THE ARCHIVE" : "영상으로 만난 기록"}</span>
          </Link>
          <div className="video-feature__body">
            <span className="video-feature__eyebrow">WISHWIND · VIDEO ARCHIVE</span>
            <p className="video-feature__intro">{lang === "en" ? "A story beyond the screen" : "짧은 영상 뒤에 남은 이야기"}</p>
            <h3>{items[0].title}</h3>
            <p className="video-feature__meta">{[occurredYear(items[0].occurredAt), items[0].location].filter(Boolean).join(" · ")}</p>
            <Link className="video-feature__case" href={`/cases/${items[0].slug}`}>{lang === "en" ? "Explore the full record" : "사건 기록 펼쳐 보기"} <span aria-hidden>→</span></Link>
            <div className="video-feature__channels"><a className="video-feature__social" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label={lang === "en" ? "Wishwind Instagram (opens in a new tab)" : "위시윈드 인스타그램 (새 창)"}><FaInstagram aria-hidden /></a></div>
          </div>
        </div>
      )}
      <ul ref={listRef} className="home-reel-list -mx-6 flex snap-x snap-mandatory scroll-px-6 gap-3 overflow-x-auto px-6 pb-2 [scrollbar-width:none] md:gap-4 [&::-webkit-scrollbar]:hidden">
        {items.length === 0 && [0, 1, 2, 3].map((slot) => (
          <li key={slot} aria-hidden="true" className="aspect-[3/4] w-[11.5rem] shrink-0 snap-start rounded-2xl bg-surface md:w-[13.5rem]" />
        ))}
        {items.slice(reel ? 0 : 1).map((c, index) => (
          <li key={c.slug} className="home-reel-item w-[11.5rem] shrink-0 snap-start md:w-[13.5rem]">
            <HomeReelCard c={c} eager={index < 4} highPriority={index === 0} latest={false} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 세로 영상 모양 카드. 이미지가 있으면 그림 위에 제목, 없으면 줄 친 종이 카드에 연도와 제목 */
export function HomeReelCard({ c, eager = false, highPriority = false, latest = false }: { c: ReelItem; eager?: boolean; highPriority?: boolean; latest?: boolean }) {
  const { lang } = useLang();
  const showUnsolved = c.category === "OTHER" && c.status === "UNSOLVED";
  const color = showUnsolved ? CASE_STAMP.UNSOLVED.color : (CATEGORY_COLOR[c.category] ?? "#888");
  const L = caseLabels(lang);
  const label = showUnsolved ? L.stamp.UNSOLVED.label : L.category[c.category];
  const year = occurredYear(c.occurredAt);
  const badgeText = lang === "en" ? "Latest" : "최근 영상";
  // 카드를 누르면 사건 기록(서류철)이 열리고, 가운데 버튼을 누르면 영상이 나옴 → 둘을 글로 구분해 둠
  const readText = lang === "en" ? "Read the case file →" : "사건 기록 읽기 →";
  // 사진 위에서는 어두운 알약에 밝은 글자(사진이 밝아도 읽힘), 종이 카드에서는 브랜드색 알약
  const photoBadge = latest && <span className="ml-auto rounded-full bg-[#1f1a14]/75 px-2.5 py-0.5 text-[0.6875rem] font-bold text-[#fff6e6] ring-1 ring-white/25 backdrop-blur-sm">{badgeText}</span>;
  const paperBadge = latest && <span className="ml-auto rounded-full bg-brand-fg px-2.5 py-0.5 text-[0.6875rem] font-bold text-surface">{badgeText}</span>;

  // ▶ 재생 버튼은 카드(사건 기록 링크) 밖에 겹쳐 둠. 링크 안에 버튼을 넣을 수 없기 때문
  const play = <ReelPlayButton item={c} lang={lang} variant={c.thumbnailUrl ? "photo" : "paper"} />;

  if (!c.thumbnailUrl) {
    return (
      <div className="relative">
      <Link
        href={`/cases/${c.slug}`}
        className="group relative flex aspect-[3/4] flex-col overflow-hidden rounded-2xl bg-surface p-4 outline-none transition-transform duration-300 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-foreground motion-reduce:transition-none [background-image:repeating-linear-gradient(180deg,transparent_0_23px,var(--line)_23px_24px)]"
      >
        <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold text-muted">
          <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: color }} />
          {label}
          {paperBadge}
        </p>
        <p className="mt-auto line-clamp-2 font-display text-[1rem] font-extrabold leading-snug break-keep [overflow-wrap:anywhere] group-hover:text-brand-fg">{c.title}</p>
        {(year || c.location) && <p className="mt-1 line-clamp-1 text-[0.6875rem] text-muted">{[year, c.location].filter(Boolean).join(", ")}</p>}
        <p className="mt-1.5 text-[0.6875rem] font-bold text-brand-fg">{readText}</p>
      </Link>
      {play}
      </div>
    );
  }

  return (
    <div className="relative">
    <Link
      href={`/cases/${c.slug}`}
      className="group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-surface outline-none focus-visible:ring-2 focus-visible:ring-foreground"
    >
      <div aria-hidden className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none">
        <ReelThumbnail key={c.thumbnailUrl} url={c.thumbnailUrl} category={c.category} eager={eager} highPriority={highPriority} />
      </div>
      {/* 밝은 사진(불빛·눈) 위에서도 글자가 읽히게: 아래쪽을 길고 부드럽게 어둡히고, 글자 뒤만 살짝 흐림 */}
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgb(22_17_12/0.97)_0%,rgb(22_17_12/0.88)_26%,rgb(22_17_12/0.6)_48%,rgb(22_17_12/0.18)_70%,transparent_88%)]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[62%] backdrop-blur-[3px] [mask-image:linear-gradient(to_top,#000_45%,transparent)]" />
      <div className="absolute inset-x-0 bottom-0 p-3.5 text-[#f6f1e7]">
        <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold [text-shadow:0_1px_2px_rgb(0_0_0/0.6)]">
          <span aria-hidden className="size-1.5 rounded-full ring-1 ring-white/50" style={{ backgroundColor: color }} />
          {label}
          {photoBadge}
        </p>
        <p className="mt-1.5 line-clamp-3 font-display text-[1rem] font-extrabold leading-snug break-keep [overflow-wrap:anywhere] [text-shadow:0_1px_2px_rgb(0_0_0/0.65),0_0_14px_rgb(0_0_0/0.4)]">{c.title}</p>
        {(year || c.location) && <p className="mt-1 line-clamp-1 text-[0.6875rem] text-[#f6f1e7]/85 [text-shadow:0_1px_2px_rgb(0_0_0/0.6)]">{[year, c.location].filter(Boolean).join(", ")}</p>}
        <p className="mt-1.5 text-[0.6875rem] font-bold text-[#f2d2b4] [text-shadow:0_1px_2px_rgb(0_0_0/0.6)]">{readText}</p>
      </div>
    </Link>
    {play}
    </div>
  );
}
