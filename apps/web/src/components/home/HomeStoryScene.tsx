"use client";

import Image from "next/image";
import Link from "@/i18n/Link";
import { useEffect, useRef } from "react";
import { useAnimationFrame, useReducedMotion, useScroll, useVelocity } from "motion/react";
import { useLang } from "@/components/home/HomeLangContext";
import "./story.css";

export type StoryData = { caseCount: number | null; missingCount: number | null; names: string[] };

const BLADES = ["#c9785a", "#76a487", "#d3a654", "#7f99b2"];
const FOLDS = ["#9d5a40", "#55836a", "#ad853a", "#5f7a95"];

const COPY = {
  ko: {
    eyebrow: "WISHWIND · 잊지 않는 바람",
    title: ["잊지 않도록,", "함께 기억합니다."],
    sub: "한 사람의 이야기에서 시작해, 더 나은 내일을 바라는 기록장.",
    cases: (n: number) => `기록된 사건 ${n.toLocaleString("ko-KR")}건`,
    missing: (n: number) => `돌아오기를 기다리는 사람 ${n.toLocaleString("ko-KR")}명`,
    ctaCases: "사건 기록 보기",
    ctaMissing: "기다리는 사람들",
  },
  en: {
    eyebrow: "WISHWIND · A WIND THAT REMEMBERS",
    title: ["So no story", "is forgotten."],
    sub: "A place to remember each story and wish for a kinder tomorrow.",
    cases: (n: number) => `${n.toLocaleString("en-US")} cases on record`,
    missing: (n: number) => `${n.toLocaleString("en-US")} people still awaited`,
    ctaCases: "Read the case files",
    ctaMissing: "The people we wait for",
  },
};

/** 바람개비 날개 넷. 날개마다 접힌 그늘을 얹음 */
function Pinwheel({ rotor }: { rotor: React.RefObject<SVGGElement | null> }) {
  return (
    <svg viewBox="-110 -110 220 220" className="story-pinwheel" aria-hidden>
      <g ref={rotor}>
        {BLADES.map((c, i) => (
          <g key={c} transform={`rotate(${i * 90})`}>
            <path d="M0 0 L0 -104 Q66 -98 74 -30 Z" fill={c} />
            <path d="M0 0 L74 -30 L30 -24 Z" fill={FOLDS[i]} />
          </g>
        ))}
        <circle r="7" fill="#f4ecdc" />
        <circle r="2.4" fill="#8a7a60" />
      </g>
    </svg>
  );
}

export function HomeStoryScene({ data }: { data?: StoryData }) {
  const { lang } = useLang();
  const t = COPY[lang];
  const reduced = useReducedMotion() ?? false;
  const wrap = useRef<HTMLElement>(null);
  const rotor = useRef<SVGGElement>(null);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const visible = useRef(true);
  const motionState = useRef({ angle: 18, speed: 40, gust: 0 });

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { visible.current = e.isIntersecting; });
    io.observe(el);
    let last: { x: number; y: number } | null = null;
    const onTouch = (e: TouchEvent) => {
      const p = e.touches[0];
      if (!p) return;
      if (last) {
        const s = motionState.current;
        s.gust = Math.min(900, s.gust + Math.hypot(p.clientX - last.x, p.clientY - last.y) * 3);
      }
      last = { x: p.clientX, y: p.clientY };
    };
    const onEnd = () => { last = null; };
    el.addEventListener("touchmove", onTouch, { passive: true });
    el.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      io.disconnect();
      el.removeEventListener("touchmove", onTouch);
      el.removeEventListener("touchend", onEnd);
    };
  }, []);

  // 평소엔 천천히 돌다가, 스크롤·손가락·마우스로 바람이 들어오면 빨라짐
  useAnimationFrame((_, delta) => {
    const g = rotor.current;
    if (!g || reduced || !visible.current || document.hidden) return;
    const s = motionState.current;
    const dt = Math.min(delta, 64) / 1000;
    const target = 40 + Math.min(Math.abs(velocity.get()), 4000) * 0.35 + s.gust;
    s.speed += (target - s.speed) * Math.min(1, dt * 2.2);
    s.gust *= Math.pow(0.25, dt);
    s.angle = (s.angle + s.speed * dt) % 360;
    g.setAttribute("transform", `rotate(${s.angle.toFixed(2)})`);
  });

  const blow = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const s = motionState.current;
    s.gust = Math.min(900, s.gust + Math.hypot(e.movementX, e.movementY) * 4);
  };

  const names = data?.names ?? [];
  const counts = [
    data?.caseCount ? t.cases(data.caseCount) : null,
    data?.missingCount ? t.missing(data.missingCount) : null,
  ].filter(Boolean) as string[];

  return (
    <section
      ref={wrap}
      aria-label={lang === "en" ? "Introduction" : "소개"}
      className="story relative left-1/2 w-screen -translate-x-1/2"
      onPointerMove={blow}
    >
      <div className="story-stage">
        <div className="story-sky" aria-hidden />
        <div className="story-frame" aria-hidden />
        <Link href="/" className="story-logo" aria-label="Wishwind 홈으로"><Image src="/wishwind-baramong-dark-480.webp" alt="Wishwind" width={480} height={209} priority /></Link>
        <div className="story-names" aria-hidden>
          {names.map((n, i) => (
            <span key={n} style={{ top: `${(i * 37) % 100}%`, animationDuration: `${34 + ((i * 13) % 30)}s`, animationDelay: `${-((i * 7.3) % 40)}s`, fontSize: `${0.85 + ((i * 5) % 6) / 10}rem` }}>{n}</span>
          ))}
        </div>

        <div className="story-pole" aria-hidden />
        <div className="story-wheel">
          <Link href="/cases" className="story-wheel__hit" aria-label={lang === "en" ? "Explore case files" : "바람개비를 눌러 사건 기록실로 가기"}>
            <Pinwheel rotor={rotor} />
          </Link>
        </div>

        <div className="story-mascot" aria-hidden>
          <Image src="/images/brand/baramong-sns.png" alt="" width={656} height={678} />
        </div>

        <svg className="story-hills" viewBox="0 0 1440 260" preserveAspectRatio="none" aria-hidden>
          <path d="M0 120 C220 70 380 140 620 96 C860 52 1040 120 1240 84 C1340 66 1400 78 1440 86 V260 H0 Z" className="story-hill story-hill--back" />
          <path d="M0 170 C260 120 460 190 720 150 C980 110 1160 176 1440 140 V260 H0 Z" className="story-hill story-hill--mid" />
          <path d="M0 218 C300 186 520 236 800 206 C1080 176 1260 222 1440 200 V260 H0 Z" className="story-hill story-hill--front" />
        </svg>

        <div className="story-copy">
          <div className="story-beat">
            <p className="story-eyebrow">{t.eyebrow}</p>
            <h1 className="story-title">{t.title.map((l) => <span key={l}>{l}</span>)}</h1>
            <p className="story-sub">{t.sub}</p>
            {counts.length > 0 && <p className="story-counts">{counts.map((c) => <span key={c}>{c}</span>)}</p>}
          </div>
        </div>
        <div className="story-ctas">
          <Link href="/cases" className="story-cta story-cta--solid">{t.ctaCases}</Link>
          <Link href="/missing" className="story-cta">{t.ctaMissing}</Link>
        </div>
        <div className="story-signature" aria-hidden>
          <span>WISH</span><span>·</span><span>WIND</span>
          <span className="story-signature__line" />
          <span>{lang === "ko" ? "기억을 이어가는 작은 바람" : "A little wind carrying our memories"}</span>
        </div>
      </div>
    </section>
  );
}
