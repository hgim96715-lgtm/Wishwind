"use client";

import Image from "next/image";
import Link from "@/i18n/Link";
import { useEffect, useRef, useState } from "react";
import { motion, useAnimationFrame, useReducedMotion, useScroll, useTransform, useVelocity, type MotionValue } from "motion/react";
import { useLang } from "@/components/home/HomeLangContext";
import "./story.css";

export type StoryData = { caseCount: number | null; missingCount: number | null; names: string[] };

const BLADES = ["#c9785a", "#76a487", "#d3a654", "#7f99b2"];
const FOLDS = ["#9d5a40", "#55836a", "#ad853a", "#5f7a95"];

const COPY = {
  ko: {
    beats: [
      { lines: ["어떤 이름은", "바람이 멈추면", "잊힙니다."], sub: "위시윈드에는 지금도 누군가 기다리는 이름들이 있습니다." },
      { lines: ["누군가 한 번 더", "기억할 때마다,"], sub: "멈춰 있던 바람개비가 조금씩 돌기 시작합니다." },
      { lines: ["작은 바람이 모이면,", "바람개비가 돕니다."], sub: "지난 사건을 함께 기억하고, 실종된 사람이 돌아오기를, 같은 일이 다시 없기를 바랍니다." },
    ],
    cases: (n: number) => `기록된 사건 ${n.toLocaleString("ko-KR")}건`,
    missing: (n: number) => `돌아오기를 기다리는 사람 ${n.toLocaleString("ko-KR")}명`,
    ctaCases: "사건 기록 보기",
    ctaMissing: "기다리는 사람들",
    cue: "내려서 바람을 보내 주세요",
  },
  en: {
    beats: [
      { lines: ["Some names fade", "when the wind stops."], sub: "Wishwind keeps the names someone is still waiting for." },
      { lines: ["Each time someone", "remembers once more,"], sub: "a still pinwheel begins to turn." },
      { lines: ["When small wishes gather,", "the windmill turns."], sub: "We remember past incidents together, and wish for the missing to return — and for such things never to happen again." },
    ],
    cases: (n: number) => `${n.toLocaleString("en-US")} cases on record`,
    missing: (n: number) => `${n.toLocaleString("en-US")} people still awaited`,
    ctaCases: "Read the case files",
    ctaMissing: "The people we wait for",
    cue: "Scroll to send the wind",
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

function Beat({ i, progress, ranges, first, last, children }: { i: number; progress: MotionValue<number>; ranges: number[]; first?: boolean; last?: boolean; children: React.ReactNode }) {
  const opacity = useTransform(progress, ranges, first ? [1, 1, 1, 0] : last ? [0, 1, 1, 1] : [0, 1, 1, 0]);
  const y = useTransform(progress, ranges, first ? [0, 0, 0, -40] : last ? [40, 0, 0, 0] : [40, 0, 0, -40]);
  const pointerEvents = useTransform(opacity, (o) => (o > 0.6 ? "auto" : "none"));
  return <motion.div className="story-beat" style={{ opacity, y, pointerEvents, zIndex: i + 1 }}>{children}</motion.div>;
}

export function HomeStoryScene({ data }: { data?: StoryData }) {
  const { lang } = useLang();
  const t = COPY[lang];
  const reduced = useReducedMotion() ?? false;
  const wrap = useRef<HTMLElement>(null);
  const rotor = useRef<SVGGElement>(null);
  const { scrollYProgress, scrollY } = useScroll({ target: wrap, offset: ["start start", "end end"] });
  const velocity = useVelocity(scrollY);
  const visible = useRef(true);
  const motionState = useRef({ angle: 18, speed: 6, gust: 0 });

  const namesOpacity = useTransform(scrollYProgress, [0, 0.3, 0.62, 0.78], [0.3, 0.5, 0.85, 0.18]);
  const cueOpacity = useTransform(scrollYProgress, [0, 0.08], [1, 0]);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 899px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  // 좁은 화면에서는 마지막 문장·버튼과 겹치지 않게, 바람개비가 작아지며 언덕 쪽으로 내려감
  const wheelScale = useTransform(scrollYProgress, narrow ? [0, 0.66, 0.8] : [0, 1], narrow ? [0.96, 1, 0.7] : [0.94, 1.06]);
  const wheelShift = useTransform(scrollYProgress, [0.66, 0.8], narrow ? ["0svh", "11svh"] : ["0svh", "0svh"]);
  const mascotOpacity = useTransform(scrollYProgress, [0.68, 0.8], [0, 1]);
  const mascotY = useTransform(scrollYProgress, [0.68, 0.8], [30, 0]);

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

  useAnimationFrame((_, delta) => {
    const g = rotor.current;
    if (!g || reduced || !visible.current || document.hidden) return;
    const s = motionState.current;
    const dt = Math.min(delta, 64) / 1000;
    const target = 6 + scrollYProgress.get() * 420 + Math.min(Math.abs(velocity.get()), 4000) * 0.3 + s.gust;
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
  const tap = () => { motionState.current.gust = Math.min(900, motionState.current.gust + 500); };

  const names = data?.names ?? [];
  const counts = [
    data?.caseCount ? t.cases(data.caseCount) : null,
    data?.missingCount ? t.missing(data.missingCount) : null,
  ].filter(Boolean) as string[];

  const final = (
    <>
      <h1 className="story-title">{t.beats[2].lines.map((l) => <span key={l}>{l}</span>)}</h1>
      <p className="story-sub">{t.beats[2].sub}</p>
      {counts.length > 0 && <p className="story-counts">{counts.map((c) => <span key={c}>{c}</span>)}</p>}
      <div className="story-ctas">
        <Link href="/cases" className="story-cta story-cta--solid">{t.ctaCases}</Link>
        <Link href="/missing" className="story-cta">{t.ctaMissing}</Link>
      </div>
    </>
  );

  return (
    <section
      ref={wrap}
      aria-label={lang === "en" ? "Introduction" : "소개"}
      className={`story relative left-1/2 w-screen -translate-x-1/2 ${reduced ? "story--still" : ""}`}
      onPointerMove={blow}
    >
      <div className="story-stage">
        <div className="story-sky" aria-hidden />
        <Link href="/" className="story-logo" aria-label="Wishwind 홈으로"><Image src="/wishwind-baramong-dark-480.webp" alt="Wishwind" width={480} height={209} priority /></Link>
        <motion.div className="story-names" aria-hidden style={{ opacity: reduced ? 0.5 : namesOpacity }}>
          {names.map((n, i) => (
            <span key={n} style={{ top: `${(i * 37) % 100}%`, animationDuration: `${34 + ((i * 13) % 30)}s`, animationDelay: `${-((i * 7.3) % 40)}s`, fontSize: `${0.85 + ((i * 5) % 6) / 10}rem` }}>{n}</span>
          ))}
        </motion.div>

        <motion.div className="story-pole" aria-hidden style={reduced ? undefined : { y: wheelShift }} />
        <motion.div className="story-wheel" style={reduced ? undefined : { scale: wheelScale, y: wheelShift }}>
          <button type="button" className="story-wheel__hit" onClick={tap} aria-label={lang === "en" ? "Blow on the pinwheel" : "바람개비에 바람 보내기"}>
            <Pinwheel rotor={rotor} />
          </button>
        </motion.div>

        <motion.div className="story-mascot" aria-hidden style={reduced ? undefined : { opacity: mascotOpacity, y: mascotY }}>
          <Image src="/images/brand/baramong-sns.png" alt="" width={656} height={678} />
        </motion.div>

        <svg className="story-hills" viewBox="0 0 1440 260" preserveAspectRatio="none" aria-hidden>
          <path d="M0 120 C220 70 380 140 620 96 C860 52 1040 120 1240 84 C1340 66 1400 78 1440 86 V260 H0 Z" className="story-hill story-hill--back" />
          <path d="M0 170 C260 120 460 190 720 150 C980 110 1160 176 1440 140 V260 H0 Z" className="story-hill story-hill--mid" />
          <path d="M0 218 C300 186 520 236 800 206 C1080 176 1260 222 1440 200 V260 H0 Z" className="story-hill story-hill--front" />
        </svg>

        <div className="story-copy">
          {reduced ? (
            <div className="story-beat" style={{ opacity: 1 }}>{final}</div>
          ) : (
            <>
              <Beat i={0} progress={scrollYProgress} ranges={[0, 0.02, 0.26, 0.34]} first>
                <p className="story-title story-title--quiet">{t.beats[0].lines.map((l) => <span key={l}>{l}</span>)}</p>
                <p className="story-sub">{t.beats[0].sub}</p>
              </Beat>
              <Beat i={1} progress={scrollYProgress} ranges={[0.34, 0.42, 0.58, 0.66]}>
                <p className="story-title story-title--quiet">{t.beats[1].lines.map((l) => <span key={l}>{l}</span>)}</p>
                <p className="story-sub">{t.beats[1].sub}</p>
              </Beat>
              <Beat i={2} progress={scrollYProgress} ranges={[0.66, 0.76, 0.9, 1]} last>{final}</Beat>
            </>
          )}
        </div>

        {!reduced && <motion.p className="story-cue" style={{ opacity: cueOpacity }} aria-hidden>{t.cue}<span /></motion.p>}
      </div>
    </section>
  );
}
