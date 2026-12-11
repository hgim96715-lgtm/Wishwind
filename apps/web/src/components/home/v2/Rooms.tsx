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
  const ref = useRef<HTMLSpanElement>(null);
  const lines = [missing ? t.waiting(missing) : null, t.lantern].filter(Boolean) as string[];
  const i = useCycle(lines.length, 3600, ref);
  return (
    <span ref={ref} className="hv2-swap">
      {lines.map((l, k) => <span key={l} data-off={k !== i % lines.length || undefined} aria-hidden={k !== i % lines.length}>{l}</span>)}
    </span>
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
    <div ref={ref} className="hv2-feed" aria-hidden>
      {list.map((l, k) => <span key={k} data-pos={k === cur ? undefined : k === (cur - 1 + list.length) % list.length ? "prev" : "next"}>{l}</span>)}
    </div>
  );
}

/** 카드 사이를 잇는 점선 화살표 (왼쪽 카드 → 오른쪽 카드, 다음은 반대로) */
function Connector({ flip }: { flip: boolean }) {
  return (
    <svg className="hv2-way__link" data-flip={flip || undefined} viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden>
      <path d="M20 0 V20 H80 V36" vectorEffect="non-scaling-stroke" />
      <path d="M76 31 L80 38 L84 31" vectorEffect="non-scaling-stroke" style={{ strokeDasharray: "none", animation: "none" }} />
    </svg>
  );
}

/**
 * 둘러보기 4개 공간: 서류철 탭이 달린 가로 카드 넷을 좌우로 엇갈려 놓고 점선 화살표로 이음.
 * 카드마다 공간 색 미니 바람개비 + 그 방의 바라몽, 아래 한 줄은 공간마다 다른 미세 모션
 */
export function Rooms({ lang, recent, missing, changes, briefing }: { lang: "ko" | "en"; recent: string[]; missing: number | null; changes: { caseTitle: string; name: string; year: number | null }[]; briefing: string[] }) {
  const t = ROOMS[lang];
  return (
    <section className="hv2-section hv2-rooms" aria-labelledby="hv2-rooms-title">
      <div data-trail className="hv2-reveal">
        <p className="hv2-eyebrow">{t.eyebrow}</p>
        <h2 id="hv2-rooms-title" className="hv2-h2 mt-3">{t.title}</h2>
        <p className="hv2-lead">{t.lead}</p>
      </div>
      <ol className="hv2-way">
        {t.items.map((r, i) => {
          const slug = r.slug as Slug;
          return (
            <li key={slug} className="hv2-way__item" data-side={i % 2 ? "r" : "l"}>
              <Link href={r.href} className="hv2-way__card hv2-reveal" data-trail={i === 3 ? "" : undefined} style={{ ["--room" as string]: COLOR[slug][0], ["--room-2" as string]: COLOR[slug][1] }}>
                <span className="hv2-way__tab" aria-hidden />
                <span className="hv2-way__copy">
                  <span className="hv2-way__title"><span className="hv2-way__no">{String(i + 1).padStart(2, "0")}</span>{r.title}</span>
                  <span className="hv2-way__text">{r.text}</span>
                </span>
                <span className="hv2-way__art" aria-hidden>
                  <MiniPinwheel slug={slug} />
                  <Image src={`/images/rooms/${slug}-character.webp`} alt="" width={256} height={256} className="hv2-way__char" />
                </span>
                <span className="hv2-way__motion">
                  {slug === "cases" && <CasesMotion titles={recent} />}
                  {slug === "missing" && <MissingMotion missing={missing} lang={lang} />}
                  {slug === "changes" && <ChangesMotion changes={changes} lang={lang} />}
                  {slug === "briefing" && <BriefingMotion lines={briefing} lang={lang} />}
                </span>
                <LuArrowRight aria-hidden className="hv2-way__go" />
              </Link>
              {i < t.items.length - 1 && <Connector flip={i % 2 === 1} />}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
