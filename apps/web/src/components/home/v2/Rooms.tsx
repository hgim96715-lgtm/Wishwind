"use client";

import Image from "next/image";
import Link from "@/i18n/Link";
import { useEffect, useRef, useState } from "react";
import { LuArrowRight } from "react-icons/lu";

type Slug = "cases" | "missing" | "changes" | "briefing";

const ROOMS = {
  ko: {
    eyebrow: "Four rooms",
    title: "어떤 이야기를 만나볼까요?",
    lead: "기억하고 싶은 곳에서 천천히 시작해 보세요.",
    items: [
      { slug: "cases", href: "/cases", title: "사건 기록실", text: "끝난 사건과 미제 사건의 흐름을 기록으로 따라가는 곳" },
      { slug: "missing", href: "/missing", title: "실종자들의 정원", text: "지금도 누군가 돌아오기를 기다리는 사람들의 이야기" },
      { slug: "changes", href: "/changes#case-changes", title: "사건이 바꾼 것들", text: "사건 이후 달라진 법과 제도, 남은 사람들이 바꾼 것" },
      { slug: "briefing", href: "/briefing", title: "바람 브리핑", text: "새 사건 소식과 통계, 오늘 함께 기억할 한 사람" },
    ],
    go: "들어가기",
    waiting: (n: number) => `${n.toLocaleString("ko-KR")}명이 돌아오기를 기다려요`,
    lantern: "오늘도 작은 등불을 켜 둡니다",
    live: "BRIEFING",
  },
  en: {
    eyebrow: "Four rooms",
    title: "Where would you like to begin?",
    lead: "Choose a place to explore, at your own pace.",
    items: [
      { slug: "cases", href: "/cases", title: "Case Files", text: "Follow solved and unsolved cases through the record" },
      { slug: "missing", href: "/missing", title: "Garden of the Missing", text: "People someone is still waiting to see come home" },
      { slug: "changes", href: "/changes#case-changes", title: "What Changed", text: "Laws and systems that changed after each case" },
      { slug: "briefing", href: "/briefing", title: "Wind Briefing", text: "New case reports, statistics, and one person to remember today" },
    ],
    go: "Enter",
    waiting: (n: number) => `${n.toLocaleString("en-US")} people are still awaited`,
    lantern: "A small lantern stays lit tonight",
    live: "BRIEFING",
  },
} as const;

const COLOR: Record<Slug, [string, string]> = {
  cases: ["#c9785a", "#9d5a40"],
  missing: ["#76a487", "#4f7f63"],
  changes: ["#d3a654", "#946d27"],
  briefing: ["#7f99b2", "#4f6c8c"],
};

function MiniPinwheel({ slug }: { slug: Slug }) {
  const [c, f] = COLOR[slug];
  return (
    <svg viewBox="-60 -60 120 120" className="hv2-room__mini" aria-hidden>
      {[0, 90, 180, 270].map((r, i) => (
        <g key={r} transform={`rotate(${r})`}>
          <path d="M0 0 L0 -54 Q35 -51 39 -15 Z" fill={i % 2 ? f : c} opacity={0.9} />
        </g>
      ))}
      <circle r="5" fill="#fff8ea" />
    </svg>
  );
}

/** 주기적으로 다음 값으로 넘어가는 번호 (동작 줄이기면 멈춤, 화면 밖이면 쉼) */
function useCycle(n: number, ms: number, el: React.RefObject<HTMLElement | null>) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    const io = el.current ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; }) : null;
    if (el.current) io?.observe(el.current);
    const t = window.setInterval(() => { if (visible && !document.hidden) setI((v) => v + 1); }, ms);
    return () => { clearInterval(t); io?.disconnect(); };
  }, [n, ms, el]);
  return i;
}

function CasesMotion({ titles }: { titles: string[] }) {
  if (titles.length === 0) return null;
  const list = [...titles, ...titles];
  return (
    <div className="hv2-ticker" aria-hidden>
      <div className="hv2-ticker__track">{list.map((t, i) => <span key={i}>{t}</span>)}</div>
    </div>
  );
}

function MissingMotion({ missing, lang }: { missing: number | null; lang: "ko" | "en" }) {
  const t = ROOMS[lang];
  const ref = useRef<HTMLDivElement>(null);
  const lines = [missing ? t.waiting(missing) : null, t.lantern].filter(Boolean) as string[];
  const i = useCycle(lines.length, 3600, ref);
  const dots = [[8, 40], [22, 12], [38, 55], [55, 20], [70, 46], [86, 15], [93, 60]];
  return (
    <div ref={ref}>
      <div className="hv2-glow" aria-hidden>
        {dots.map(([x, y], k) => <i key={k} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${k * -0.55}s` }} />)}
      </div>
      <span className="hv2-swap">
        {lines.map((l, k) => <span key={l} data-off={k !== i % lines.length || undefined} aria-hidden={k !== i % lines.length}>{l}</span>)}
      </span>
    </div>
  );
}

function ChangesMotion({ changes, lang }: { changes: { caseTitle: string; name: string; year: number | null }[]; lang: "ko" | "en" }) {
  const ref = useRef<HTMLDivElement>(null);
  const i = useCycle(changes.length, 4200, ref);
  const fallback = lang === "en" ? { caseTitle: "A case", name: "A new law", year: null } : { caseTitle: "한 사건", name: "새로운 제도", year: null };
  const c = changes[i % Math.max(1, changes.length)] ?? fallback;
  return (
    <div ref={ref} className="hv2-mini-tl" aria-hidden>
      <span className="hv2-mini-tl__a">{c.caseTitle}</span>
      <svg viewBox="0 0 56 16"><path d="M2 8 H48" /><path d="M44 3 L52 8 L44 13" style={{ strokeDasharray: "none", animation: "none" }} /></svg>
      <span className="hv2-mini-tl__b">{c.name}</span>
      {c.year && <span className="hv2-mini-tl__year">{lang === "en" ? `Changed in ${c.year}` : `${c.year}년에 바뀜`}</span>}
    </div>
  );
}

function BriefingMotion({ lines, lang }: { lines: string[]; lang: "ko" | "en" }) {
  const ref = useRef<HTMLDivElement>(null);
  const list = lines.length ? lines : [lang === "en" ? "New case reports and statistics, gathered daily." : "새 사건 소식과 통계를 매일 모아 둡니다."];
  const i = useCycle(list.length, 4000, ref);
  const cur = i % list.length;
  return (
    <div ref={ref}>
      <span className="hv2-feed__live">{ROOMS[lang].live}</span>
      <div className="hv2-feed" aria-hidden>
        {list.map((l, k) => <span key={k} data-pos={k === cur ? undefined : k === (cur - 1 + list.length) % list.length ? "prev" : "next"}>{l}</span>)}
      </div>
    </div>
  );
}

/**
 * 둘러보기 4개 공간. 휴대폰에서는 스크롤하면 카드가 화면에 멈춰 서고 다음 카드가 그 위로 겹쳐 쌓임
 * (아래 카드는 살짝 작아지고 어두워짐). 태블릿·접는 화면은 CSS가 2x2 비대칭 격자로 바꿈
 */
export function Rooms({ lang, recent, missing, changes, briefing }: { lang: "ko" | "en"; recent: string[]; missing: number | null; changes: { caseTitle: string; name: string; year: number | null }[]; briefing: string[] }) {
  const t = ROOMS[lang];
  const stack = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stack.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const mq = window.matchMedia("(min-width: 768px)");
    let raf = 0;
    const update = () => {
      raf = 0;
      const cards = [...el.querySelectorAll<HTMLElement>(".hv2-room")];
      if (mq.matches) { cards.forEach((c) => { c.style.removeProperty("--shrink"); c.style.removeProperty("--dim"); }); return; }
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        if (!next) return;
        const a = card.getBoundingClientRect(), b = next.getBoundingClientRect();
        // 다음 카드가 이 카드를 얼마나 덮었는지 (0~1)
        const cover = Math.max(0, Math.min(1, (a.bottom - b.top) / a.height));
        card.style.setProperty("--shrink", String(1 - cover * 0.06));
        card.style.setProperty("--dim", String(1 - cover * 0.12));
      });
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);
  return (
    <section className="hv2-section hv2-rooms" aria-labelledby="hv2-rooms-title">
      <div data-trail className="hv2-reveal">
        <p className="hv2-eyebrow">{t.eyebrow}</p>
        <h2 id="hv2-rooms-title" className="hv2-h2 mt-3">{t.title}</h2>
        <p className="hv2-lead">{t.lead}</p>
      </div>
      <div ref={stack} className="hv2-stack">
        {t.items.map((r, i) => {
          const slug = r.slug as Slug;
          return (
            <Link key={slug} href={r.href} className="hv2-room" data-trail={i === 3 ? "" : undefined} style={{ ["--i" as string]: i, ["--room" as string]: COLOR[slug][0], ["--room-2" as string]: COLOR[slug][1] }}>
              <div className="hv2-room__top">
                <span className="hv2-room__no">{String(i + 1).padStart(2, "0")}</span>
                <MiniPinwheel slug={slug} />
              </div>
              {/* 바라몽은 소개 글 옆 제자리에 둠 (아래 움직이는 글·띠와 겹치지 않게) */}
              <div className="hv2-room__head">
                <h3 className="hv2-room__title">{r.title}</h3>
                <p className="hv2-room__text">{r.text}</p>
                <Image src={`/images/rooms/${slug}-character.webp`} alt="" width={256} height={256} className="hv2-room__char" />
              </div>
              <div className="hv2-room__motion">
                {slug === "cases" && <CasesMotion titles={recent} />}
                {slug === "missing" && <MissingMotion missing={missing} lang={lang} />}
                {slug === "changes" && <ChangesMotion changes={changes} lang={lang} />}
                {slug === "briefing" && <BriefingMotion lines={briefing} lang={lang} />}
                <span className="hv2-room__go">{t.go} <LuArrowRight aria-hidden /></span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
