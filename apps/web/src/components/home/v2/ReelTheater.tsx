"use client";

import Link from "@/i18n/Link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FaInstagram } from "react-icons/fa";
import { LuArrowRight, LuArrowUpRight, LuChevronLeft, LuChevronRight, LuPlay } from "react-icons/lu";
import { ReelPlayer } from "@/components/home/ReelPlay";
import { CASE_STAMP, CATEGORY_COLOR, caseLabels } from "@/lib/cases/labels";
import { INSTAGRAM_URL } from "@/lib/site";
import type { ReelCaseItem } from "@/lib/cases/types";

const ADVANCE_MS = 7000;

function year(iso: string | null) {
  return iso ? new Date(iso).getFullYear().toString() : null;
}

/** 사파리는 React가 그린 muted를 믿지 않아서, 직접 음소거하고 재생함. 막히면 처음 닿는 순간에 다시 시도 */
function ShotVideo({ src, poster }: { src: string; poster?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    v.defaultMuted = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    const go = () => { void v.play().catch(() => {}); };
    const retry = () => { if (v.paused) go(); };
    go();
    v.addEventListener("loadeddata", go);
    window.addEventListener("touchstart", retry, { once: true, passive: true });
    window.addEventListener("scroll", retry, { once: true, passive: true });
    return () => {
      v.removeEventListener("loadeddata", go);
      window.removeEventListener("touchstart", retry);
      window.removeEventListener("scroll", retry);
    };
  }, [src]);
  return <video ref={ref} className="rt-shot__video" src={src} muted autoPlay loop playsInline preload="auto" poster={poster} />;
}

function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, inView] as const;
}

/**
 * 바람 극장: 위는 지금 상영 중인 한 편(큰 화면), 아래는 포스터 줄(홈) 또는 포스터 격자(영상 페이지).
 * 포스터를 누르면(넓은 화면은 잠깐 올려 두기만 해도) 큰 화면이 그 사건으로 바뀜. 화면에 보이는 동안 7초마다 다음 편으로 넘어감.
 * 큰 화면의 버튼은 두 개뿐: 영상 재생(또는 인스타그램) / 사건 기록 읽기
 */
export function ReelTheater({ items, lang, total, layout = "row" }: { items: ReelCaseItem[]; lang: "ko" | "en"; total?: number | null; layout?: "row" | "grid" }) {
  const en = lang === "en";
  const L = caseLabels(lang);
  const [active, setActive] = useState(0);
  const [hold, setHold] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [stageRef, inView] = useInView<HTMLDivElement>();
  const rowRef = useRef<HTMLUListElement>(null);
  const holdTimer = useRef<number>(0);
  const hoverTimer = useRef<number>(0);
  const count = items.length;
  const c = items[active % Math.max(1, count)];

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // 화면에 보이고, 손대지 않았고, 동작 줄이기가 아니면 다음 편으로
  const auto = inView && !hold && !playing && !reduced && count > 1;
  useEffect(() => {
    if (!auto) return;
    const t = window.setTimeout(() => setActive((i) => (i + 1) % count), ADVANCE_MS);
    return () => window.clearTimeout(t);
  }, [auto, active, count]);

  // 고른 포스터가 줄 안에서 보이게 (페이지는 움직이지 않고 줄만 옆으로)
  useEffect(() => {
    const row = rowRef.current;
    if (!row || layout !== "row") return;
    const li = row.children[active] as HTMLElement | undefined;
    if (!li) return;
    const left = li.offsetLeft - row.clientWidth / 2 + li.clientWidth / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: reduced ? "auto" : "smooth" });
  }, [active, layout, reduced]);

  const pick = useCallback((i: number, scrollUp = false) => {
    setActive(i);
    setHold(true);
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => setHold(false), 20000);
    if (scrollUp) stageRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
  }, [reduced, stageRef]);

  useEffect(() => () => { window.clearTimeout(holdTimer.current); window.clearTimeout(hoverTimer.current); }, []);

  if (!c) return null;
  const unsolved = c.category === "OTHER" && c.status === "UNSOLVED";
  const color = unsolved ? CASE_STAMP.UNSOLVED.color : (CATEGORY_COLOR[c.category] ?? "#888");
  const label = unsolved ? L.stamp.UNSOLVED.label : L.category[c.category];
  const y = year(c.occurredAt);
  const scroll = (dir: number) => rowRef.current?.scrollBy({ left: dir * rowRef.current.clientWidth * 0.8, behavior: reduced ? "auto" : "smooth" });

  return (
    <div className="rt" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div ref={stageRef} className="rt-stage" aria-live="polite">
        {items.map((it, i) => {
          const src = it.reelPosterUrl ?? it.thumbnailUrl;
          const near = i === active || i === (active + 1) % count;
          return (
            <div key={it.slug} className="rt-shot" data-on={i === active || undefined} aria-hidden>
              {src && near ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt="" className="rt-shot__img" loading={i === 0 ? "eager" : "lazy"} />
              ) : (
                <span className="rt-shot__paper"><b>{year(it.occurredAt) ?? ""}</b></span>
              )}
              {/* 지금 상영 중인 편만 소리 없이 미리보기 (인스타 API로 받은 영상 주소가 있을 때) */}
              {i === active && it.reelVideoUrl && !reduced && inView && (
                <ShotVideo key={it.slug} src={it.reelVideoUrl} poster={src ?? undefined} />
              )}
            </div>
          );
        })}
        <div className="rt-veil" aria-hidden />
        <div className="rt-copy" key={c.slug}>
          <p className="rt-now">
            <span className="rt-now__live">{en ? "Now showing" : "지금 상영"}</span>
            <span>{String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
          </p>
          <p className="rt-cat"><i style={{ background: color }} />{label}{y && <> · {y}</>}{c.location && <> · {c.location}</>}</p>
          <h3 className="rt-title">{c.title}</h3>
          {c.summary && <p className="rt-sum">{c.summary}</p>}
          <div className="rt-actions">
            {c.reelVideoUrl || c.reelPermalink ? (
              <button type="button" className="rt-btn rt-btn--play" onClick={() => setPlaying(true)} aria-haspopup="dialog">
                <LuPlay aria-hidden /> {en ? "Play" : "재생"}
              </button>
            ) : (
              <a className="rt-btn rt-btn--play" href={c.reelPermalink ?? `${INSTAGRAM_URL}reels/`} target="_blank" rel="noopener noreferrer">
                <FaInstagram aria-hidden /> {en ? "Watch on Instagram" : "인스타그램에서 보기"} <LuArrowUpRight aria-hidden className="opacity-70" />
              </a>
            )}
            <Link href={`/cases/${c.slug}`} className="rt-btn rt-btn--ghost">{en ? "Read the case file" : "사건 기록 읽기"} <LuArrowRight aria-hidden /></Link>
          </div>
        </div>
      </div>

      {count > 1 && (
        <div className={layout === "row" ? "rt-rowwrap" : undefined}>
          {layout === "row" && (
            <>
              <button type="button" className="rt-arrow rt-arrow--l" onClick={() => scroll(-1)} aria-label={en ? "Previous" : "이전"}><LuChevronLeft aria-hidden /></button>
              <button type="button" className="rt-arrow rt-arrow--r" onClick={() => scroll(1)} aria-label={en ? "Next" : "다음"}><LuChevronRight aria-hidden /></button>
            </>
          )}
          <ul ref={rowRef} className={layout === "row" ? "rt-row" : "rt-grid"}>
            {items.map((it, i) => {
              const src = it.reelPosterUrl ?? it.thumbnailUrl;
              return (
                <li key={it.slug}>
                  <button
                    type="button"
                    className="rt-poster"
                    aria-pressed={i === active}
                    aria-label={`${it.title} ${en ? "— show above" : "— 위 화면에서 보기"}`}
                    onClick={() => pick(i, layout === "grid")}
                    onMouseEnter={() => { if (layout !== "row") return; window.clearTimeout(hoverTimer.current); hoverTimer.current = window.setTimeout(() => pick(i), 380); }}
                    onMouseLeave={() => window.clearTimeout(hoverTimer.current)}
                  >
                    {src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={src} alt="" loading="lazy" decoding="async" />
                    ) : (
                      <span className="rt-poster__paper" aria-hidden><b>{year(it.occurredAt) ?? ""}</b></span>
                    )}
                    <span className="rt-poster__title">{it.title}</span>
                    {i === 0 && <span className="rt-poster__new">{en ? "New" : "최신"}</span>}
                  </button>
                </li>
              );
            })}
            {layout === "row" && total != null && total > count && (
              <li>
                <Link href="/reels" className="rt-poster rt-poster--more">
                  <span>{en ? "All videos" : "영상 모두 보기"}</span>
                  <b>{total}</b>
                  <LuArrowRight aria-hidden />
                </Link>
              </li>
            )}
          </ul>
        </div>
      )}

      {playing && (c.reelVideoUrl || c.reelPermalink) && <ReelPlayer item={c} lang={lang} onClose={() => setPlaying(false)} />}
    </div>
  );
}
