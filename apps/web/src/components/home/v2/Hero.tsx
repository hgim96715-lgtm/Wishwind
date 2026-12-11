"use client";

import Link from "@/i18n/Link";
import { useCallback, useEffect, useRef, useState } from "react";
import { LuArrowRight } from "react-icons/lu";

type Stats = { cases: number | null; missing: number | null; unsolved: number | null };

const COPY = {
  ko: {
    eyebrow: "Wishwind · Archive",
    title: ["잊지 않도록,", "함께 기억합니다."],
    sub: "잊힌 실화와 미제 사건, 돌아오지 못한 사람들의 이야기를 수채화처럼 차분하게 기록합니다.",
    stats: ["기록된 사건", "돌아오기를 기다리는 사람", "미제 사건"],
    unit: ["건", "명", "건"],
    cta: "사건 기록 둘러보기",
    cta2: "기다리는 사람들",
    hint: "바람개비를 눌러 보세요",
    pin: "바람개비 돌리기",
    mascot: "탐정 모자를 쓰고 새싹이 돋은 기록 책을 안고 있는 바라몽 캐릭터",
  },
  en: {
    eyebrow: "Wishwind · Archive",
    title: ["So no story", "is forgotten."],
    sub: "A quiet, watercolor archive of forgotten true stories, unsolved cases and the people still awaited.",
    stats: ["Cases on record", "People still awaited", "Unsolved"],
    unit: ["", "", ""],
    cta: "Explore the case files",
    cta2: "The people we wait for",
    hint: "Tap the pinwheel",
    pin: "Spin the pinwheel",
    mascot: "Baramong in a detective hat, hugging a record book with a sprout growing from it",
  },
} as const;

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDark = () => document.documentElement.dataset.theme === "dark";

/** 화면에 들어오면 0에서 부드럽게 올라가는 숫자. 서버 그림과 동작 줄이기에서는 실제 숫자 그대로 */
function CountUp({ value, locale }: { value: number; locale: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    const fmt = (n: number) => n.toLocaleString(locale);
    el.textContent = fmt(0);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const dur = 1400;
      const step = (t: number) => {
        const p = Math.min(1, (t - start) / dur);
        el.textContent = fmt(Math.round(value * (1 - Math.pow(1 - p, 4))));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); el.textContent = fmt(value); };
  }, [value, locale]);
  return <span ref={ref}>{value.toLocaleString(locale)}</span>;
}

/** 수채화 바람개비 날개 넷 (위에서 시계 방향): 뮤트 피치 · 버터 크림 · 세이지 민트 · 미스티 스카이 블루.
 * hi=날개 바깥 밝은 물감, lo=가운데로 고이는 물감, edge=번진 가장자리 */
const BLADES = [
  { hi: "#f6d3c2", lo: "#d98f78", edge: "#c27a64", light: "#eab29c", dark: "#eab29c" },
  { hi: "#fbefcd", lo: "#e3c27f", edge: "#c9a463", light: "#f0d9a0", dark: "#f0d9a0" },
  { hi: "#dcebd6", lo: "#94b897", edge: "#7a9e80", light: "#b9d3b8", dark: "#b9d3b8" },
  { hi: "#dde7f1", lo: "#93abc8", edge: "#7a93b2", light: "#bccbdf", dark: "#bccbdf" },
];

/** 새 바라몽(탐정 모자 + 새싹 돋은 기록 책). 파일이 아직 없으면 기존 바라몽으로 대신함 */
const HERO_MASCOT = "/images/brand/baramong-detective.png";
const HERO_MASCOT_FALLBACK = "/images/rooms/principles-character.webp";

function PinwheelArt() {
  return (
    <svg viewBox="-120 -120 240 240" aria-hidden>
      <defs>
        {/* 가장자리가 흔들리며 번진 물감 + 종이 결 (모양만 한 번 그리고, 돌리기는 바깥 요소가 맡음) */}
        <filter id="hv2-wc" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="4" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="paint" />
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="9" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.28  0 0 0 0 0.2  0 0 0 0.16 0" result="grainA" />
          <feComposite in="grainA" in2="paint" operator="in" result="grainIn" />
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="21" result="bloom" />
          <feColorMatrix in="bloom" type="matrix" values="0 0 0 0 1  0 0 0 0 0.97  0 0 0 0 0.9  0 0 0 0.35 -0.12" result="bloomA" />
          <feComposite in="bloomA" in2="paint" operator="in" result="bloomIn" />
          <feMerge><feMergeNode in="paint" /><feMergeNode in="bloomIn" /><feMergeNode in="grainIn" /></feMerge>
        </filter>
        {BLADES.map((b, i) => (
          <g key={i}>
            <linearGradient id={`hv2-back-${i}`} x1="0.55" y1="0" x2="0.15" y2="1">
              <stop offset="0" stopColor={b.hi} />
              <stop offset="0.5" stopColor={b.light} />
              <stop offset="1" stopColor={b.lo} />
            </linearGradient>
            <linearGradient id={`hv2-flap-${i}`} x1="1" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={b.lo} />
              <stop offset="0.6" stopColor={b.light} />
              <stop offset="1" stopColor={b.hi} />
            </linearGradient>
          </g>
        ))}
      </defs>
      <g filter="url(#hv2-wc)">
        {BLADES.map((b, i) => (
          <g key={i} transform={`rotate(${i * 90})`}>
            {/* 날개 뒷면: 넓은 종이 면 */}
            <path d="M0 0 L-16 -102 L96 -98 Z" fill={`url(#hv2-back-${i})`} stroke={b.edge} strokeOpacity="0.3" strokeWidth="1" />
            {/* 가운데로 둥글게 접혀 들어온 앞날개 (옆 날개 위로 살짝 겹침) */}
            <path d="M0 0 L96 -98 C 92 -56 66 -14 10 8 Z" fill={`url(#hv2-flap-${i})`} stroke={b.edge} strokeOpacity="0.45" strokeWidth="1" />
            {/* 접힌 자리: 안쪽 그늘 + 바깥 빛 */}
            <path d="M3 -3 L94 -96" stroke={b.edge} strokeOpacity="0.35" strokeWidth="2.4" fill="none" />
            <path d="M0 -1 L92 -97" stroke="#fffaf0" strokeOpacity="0.6" strokeWidth="1" fill="none" />
          </g>
        ))}
      </g>
      <circle r="9" fill="#f3e6cc" stroke="#b79a6c" strokeOpacity="0.6" />
      <circle r="3" fill="#9c7f55" />
    </svg>
  );
}

/** 하이드레이션 전에 불러오기가 실패했어도 대신 그림으로 바꿔 줌 */
function MascotImg({ alt }: { alt: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const fallback = useCallback(() => {
    const img = ref.current;
    if (img && !img.src.endsWith(HERO_MASCOT_FALLBACK)) img.src = HERO_MASCOT_FALLBACK;
  }, []);
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) fallback();
  }, [fallback]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={HERO_MASCOT} alt={alt} width={720} height={852} fetchPriority="high" decoding="async" onError={fallback} />;
}

type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; rot: number; vr: number; kind: 0 | 1; color: string };

/**
 * 히어로 바람개비: 스크롤 속도에 따라 돌고, 손가락으로 톡 치거나 훅 밀면 관성을 가지고 돌며
 * 바람잎·빛 입자(canvas 2D)가 사방으로 퍼짐. 화면 밖이거나 탭이 숨겨지면 그리기를 멈춤
 */
function InteractivePinwheel({ label }: { label: string }) {
  const pin = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({ angle: 0, vel: 0.35, particles: [] as Particle[], visible: true, drag: null as null | { a: number; t: number; moved: number }, raf: 0, lastScroll: 0 });

  const burst = useCallback((power: number) => {
    const s = state.current;
    const cv = canvas.current;
    if (!cv || reduced()) return;
    const dark = isDark();
    const colors = BLADES.map((b) => (dark ? b.dark : b.light));
    const w = cv.clientWidth, h = cv.clientHeight;
    const n = Math.min(46, Math.round(10 + power * 30));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.2 + Math.random() * 3.2 * (0.6 + power);
      s.particles.push({
        x: w / 2, y: h * 0.468, // 바람개비 중심 (캔버스는 무대보다 사방 12% 넓음)
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6,
        life: 0, max: 70 + Math.random() * 60,
        size: 3 + Math.random() * 5, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.2,
        kind: dark || Math.random() < 0.35 ? 1 : 0,
        color: colors[(Math.random() * colors.length) | 0],
      });
    }
    if (s.particles.length > 160) s.particles.splice(0, s.particles.length - 160);
  }, []);

  useEffect(() => {
    const s = state.current;
    const el = pin.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    if (reduced()) return; // 동작 줄이기: 멈춘 바람개비 그대로
    const ctx = cv.getContext("2d");
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr;
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(cv);

    s.lastScroll = window.scrollY;
    const onScroll = () => {
      const dy = window.scrollY - s.lastScroll;
      s.lastScroll = window.scrollY;
      s.vel += Math.max(-6, Math.min(6, dy * 0.045));
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const io = new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; if (s.visible) loop(); }, { threshold: 0 });
    io.observe(el);

    const loop = () => {
      cancelAnimationFrame(s.raf);
      const tick = () => {
        if (!s.visible || document.hidden) return;
        if (!s.drag) {
          // 바람이 잦아들 듯 기본 속도로 천천히 돌아옴
          s.vel += (0.35 - s.vel) * 0.018;
        }
        s.angle = (s.angle + s.vel) % 360;
        el.style.transform = `translate(-50%, -50%) rotate(${s.angle}deg)`;
        if (Math.abs(s.vel) > 9 && Math.random() < 0.25) burst(0.15);
        if (ctx) {
          const w = cv.clientWidth, h = cv.clientHeight;
          ctx.clearRect(0, 0, w, h);
          const alive: Particle[] = [];
          for (const p of s.particles) {
            p.life++;
            if (p.life > p.max) continue;
            p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.025; // 바람에 실려 천천히 내려앉음
            p.vx += Math.sin((p.life + p.size * 10) / 14) * 0.04;
            p.x += p.vx; p.y += p.vy; p.rot += p.vr;
            const fade = 1 - p.life / p.max;
            ctx.globalAlpha = Math.max(0, fade) * 0.9;
            if (p.kind === 0) {
              ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
              ctx.fillStyle = p.color;
              ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
            } else {
              const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.2);
              g.addColorStop(0, "rgba(255,248,230,0.95)"); g.addColorStop(0.35, p.color); g.addColorStop(1, "rgba(255,255,255,0)");
              ctx.fillStyle = g;
              ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 2.2, 0, Math.PI * 2); ctx.fill();
            }
            alive.push(p);
          }
          ctx.globalAlpha = 1;
          s.particles = alive;
        }
        s.raf = requestAnimationFrame(tick);
      };
      s.raf = requestAnimationFrame(tick);
    };
    const onVis = () => { if (!document.hidden) loop(); };
    document.addEventListener("visibilitychange", onVis);
    loop();

    // 손가락(또는 마우스)으로 돌리기: 중심을 기준으로 움직인 각도만큼 돌리고, 놓으면 그 속도로 계속 돎
    const center = () => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const angleOf = (e: PointerEvent) => { const c = center(); return (Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180) / Math.PI; };
    const down = (e: PointerEvent) => { s.drag = { a: angleOf(e), t: performance.now(), moved: 0 }; el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (!s.drag) return;
      const a = angleOf(e);
      let d = a - s.drag.a; if (d > 180) d -= 360; if (d < -180) d += 360;
      const now = performance.now();
      const dt = Math.max(8, now - s.drag.t);
      s.vel = s.vel * 0.4 + (d / dt) * 16.7 * 0.6;
      s.drag = { a, t: now, moved: s.drag.moved + Math.abs(d) };
    };
    const up = () => {
      if (!s.drag) return;
      const tapped = s.drag.moved < 4;
      s.drag = null;
      if (tapped) s.vel += 16; // 톡 치면 훅 돌아감
      s.vel = Math.max(-40, Math.min(40, s.vel));
      burst(Math.min(1, Math.abs(s.vel) / 30));
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); s.vel += 16; burst(0.6); } };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(s.raf); ro.disconnect(); io.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); el.removeEventListener("keydown", key);
    };
  }, [burst]);

  return (
    <>
      <span className="hv2-stage__glow" aria-hidden />
      <svg className="hv2-stage__wind" viewBox="0 0 600 400" aria-hidden>
        <defs>
          <linearGradient id="hv2-gold" x1="0" x2="1">
            <stop offset="0" stopColor="#e9d3a0" stopOpacity="0" />
            <stop offset="0.3" stopColor="#e9d3a0" />
            <stop offset="0.8" stopColor="#c9a66b" />
            <stop offset="1" stopColor="#c9a66b" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M10 250 C 90 200 150 280 230 236 S 330 150 400 196 C 440 222 470 214 486 196 C 500 178 486 160 470 168 C 458 175 464 190 476 188" />
        <path d="M0 290 C 80 262 140 318 220 290 S 330 240 390 262" />
        <path d="M120 300 C 150 320 190 318 210 300 C 222 288 214 274 202 278 C 192 282 196 294 206 292" />
        <path d="M410 120 C 460 90 520 100 560 70 C 584 52 578 30 560 34 C 546 38 548 54 560 54" />
        <path d="M380 150 C 440 140 500 160 590 130" />
        <path d="M440 330 C 490 318 540 330 590 312" />
        <g className="hv2-spark">
          <circle cx="96" cy="236" r="1.8" /><circle cx="300" cy="182" r="1.4" /><circle cx="520" cy="96" r="2" />
          <circle cx="470" cy="250" r="1.5" /><circle cx="160" cy="320" r="1.3" /><circle cx="575" cy="200" r="1.6" />
        </g>
      </svg>
      <div className="hv2-stage__pole" aria-hidden />
      <div ref={pin} className="hv2-pin" role="button" tabIndex={0} aria-label={label} data-trail-start>
        <PinwheelArt />
      </div>
      <canvas ref={canvas} aria-hidden />
    </>
  );
}

export function Hero({ stats, lang }: { stats: Stats; lang: "ko" | "en" }) {
  const t = COPY[lang];
  const locale = lang === "en" ? "en-US" : "ko-KR";
  const [hint, setHint] = useState(true);
  const values = [stats.cases, stats.missing, stats.unsolved];
  return (
    <section className="hv2-hero" aria-labelledby="hv2-hero-title">
      <div className="hv2-hero__copy">
        <p className="hv2-eyebrow">{t.eyebrow}</p>
        <h1 id="hv2-hero-title" className="hv2-hero__title mt-4"><span>{t.title[0]}</span> <span>{t.title[1]}</span></h1>
        <p className="hv2-hero__sub">{t.sub}</p>
      </div>
      <div className="hv2-hero__facts">
        <dl className="hv2-stats">
          {values.map((v, i) => (
            <div key={i} className="hv2-stat">
              <dt className="sr-only">{t.stats[i]}</dt>
              <dd>
                <span className="hv2-stat__n">{v === null ? "—" : <CountUp value={v} locale={locale} />}<small className="ml-0.5 text-[0.55em] font-semibold">{v === null ? "" : t.unit[i]}</small></span>
                <span className="hv2-stat__l" aria-hidden>{t.stats[i]}</span>
              </dd>
            </div>
          ))}
        </dl>
        <div className="hv2-hero__ctas">
          <Link href="/cases" className="hv2-cta">{t.cta} <LuArrowRight aria-hidden /></Link>
          <Link href="/missing" className="hv2-cta hv2-cta--ghost">{t.cta2}</Link>
        </div>
      </div>
      <div className="hv2-stage" onPointerDown={() => setHint(false)}>
        <InteractivePinwheel label={t.pin} />
        <span className="hv2-stage__mascot">
          <MascotImg alt={t.mascot} />
        </span>
        {hint && <span className="hv2-stage__hint" aria-hidden>{t.hint}</span>}
      </div>
    </section>
  );
}
