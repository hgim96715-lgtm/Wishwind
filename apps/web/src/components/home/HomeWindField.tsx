"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/home/HomeLangContext";

export interface WindCase {
  slug: string;
  title: string;
}

/** 해 질 녘 언덕. 바람개비 하나가 사이트에 기록된 사건 하나 */
const SKY_TOP = "#18223f";
const SKY_BOTTOM = "#3a4670";
const HILLS = ["#2b3860", "#202c4f", "#17203c"];
const BLADES = ["#e08a68", "#5cb3a5", "#e6b85a", "#7fa3d6"];
const DECOR_COUNT = 48;
const MAX_PINWHEELS = 260;

const COPY = {
  ko: {
    lines: ["작은 바람이 모이면,", "바람개비가 돕니다."],
    body: "지난 사건을 함께 기억하고, 실종된 사람이 돌아오기를, 같은 일이 다시 없기를 바랍니다.",
    count: (n: number) => `언덕의 바람개비 하나가 기록된 사건 하나입니다. 지금 ${n}개가 돌고 있어요.`,
    hintMouse: "커서를 움직여 바람을 보내고, 바람개비를 눌러 사건을 열어 보세요.",
    hintTouch: "언덕을 옆으로 쓸어 바람을 보내고, 바람개비를 눌러 사건을 열어 보세요.",
    open: "사건 열기",
  },
  en: {
    lines: ["When small wishes gather,", "the windmill turns."],
    body: "We remember past incidents together, and wish for the missing to return — and for such things never to happen again.",
    count: (n: number) => `Each pinwheel on the hill is one recorded case. ${n} are turning now.`,
    hintMouse: "Move your cursor to send wind, and click a pinwheel to open its case.",
    hintTouch: "Swipe across the hill to send wind, and tap a pinwheel to open its case.",
    open: "Open case",
  },
};

interface Wheel {
  x: number; // 0~1
  layer: number; // 0 뒤 ~ 2 앞
  lift: number; // 언덕 위로 솟은 정도 (막대 길이 배수)
  size: number; // 배수
  color: number;
  angle: number;
  spin: number; // rad/s
  idx: number; // items 인덱스, 장식이면 -1
}

/** 언덕 높이 (0~1, 위에서부터의 비율) */
function hillY(layer: number, x: number) {
  const base = [0.67, 0.77, 0.88][layer];
  const amp = [0.06, 0.05, 0.045][layer];
  const f = [2.1, 2.9, 3.7][layer];
  const ph = [0.4, 2.2, 4.1][layer];
  return base - amp * Math.sin(x * Math.PI * f + ph) - amp * 0.5 * Math.sin(x * Math.PI * f * 2.3 + ph * 1.7);
}

/** 사건 순서와 상관없이 매번 같은 자리에 고르게 흩뿌림 */
function layout(count: number, named: boolean): Wheel[] {
  const wheels: Wheel[] = [];
  for (let i = 0; i < count; i++) {
    const r1 = (i * 0.6180339887 + 0.13) % 1;
    const r2 = (i * 0.7548776662 + 0.41) % 1;
    const r3 = (i * 0.5698402910 + 0.77) % 1;
    const layer = r2 < 0.45 ? 0 : r2 < 0.78 ? 1 : 2;
    wheels.push({
      x: 0.02 + r1 * 0.96,
      layer,
      lift: 1.6 + r3 * 1.4,
      size: 0.85 + r3 * 0.35,
      color: i % BLADES.length,
      angle: r3 * Math.PI * 2,
      spin: 0.4 + r1 * 0.5,
      idx: named ? i : -1,
    });
  }
  return wheels.sort((a, b) => a.layer - b.layer);
}

function drawWheel(ctx: CanvasRenderingContext2D, cx: number, groundY: number, s: number, w: Wheel, highlight: boolean, layerFade: number) {
  const stick = s * w.lift;
  const hy = groundY - stick;
  ctx.globalAlpha = layerFade;
  ctx.strokeStyle = highlight ? "#f4ecdd" : "rgba(214,222,240,0.45)";
  ctx.lineWidth = Math.max(1, s * 0.12);
  ctx.beginPath();
  ctx.moveTo(cx, groundY);
  ctx.lineTo(cx, hy);
  ctx.stroke();

  const r = highlight ? s * 1.3 : s;
  ctx.save();
  ctx.translate(cx, hy);
  ctx.rotate(w.angle);
  for (let b = 0; b < 4; b++) {
    ctx.fillStyle = BLADES[(w.color + b) % BLADES.length];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.quadraticCurveTo(r * 0.85, -r * 0.95, r * 0.62, -r * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(Math.PI / 2);
  }
  ctx.restore();
  ctx.fillStyle = "#f4ecdd";
  ctx.beginPath();
  ctx.arc(cx, hy, Math.max(1.2, r * 0.14), 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function HomeWindField({ items }: { items: WindCase[] }) {
  const { lang } = useLang();
  const t = COPY[lang];
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null);
  const hoverRef = useRef<number | null>(null);
  const [touch, setTouch] = useState(false);

  const named = items.length > 0;
  const list = named ? items.slice(0, MAX_PINWHEELS) : [];

  useEffect(() => {
    setTouch(window.matchMedia("(hover: none)").matches);
  }, []);

  useEffect(() => {
    const el = canvas.current;
    const box = wrap.current;
    if (!el || !box) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wheels = layout(named ? list.length : DECOR_COUNT, named);
    let w = 0;
    let h = 0;
    let unit = 10;

    const resize = () => {
      const r = box.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // 화면이 넓을수록, 바람개비가 적을수록 조금 크게
      unit = Math.min(15, Math.max(w < 640 ? 8.5 : 6, (w / 1200) * 12 * Math.sqrt(120 / Math.max(60, wheels.length))));
    };

    const pos = (wh: Wheel) => {
      const s = unit * wh.size * [0.62, 0.82, 1.08][wh.layer];
      const cx = wh.x * w;
      const gy = hillY(wh.layer, wh.x) * h;
      return { s, cx, gy, hy: gy - s * wh.lift };
    };

    // 바람: 포인터 위치와 속도
    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, t: 0, inside: false };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const now = performance.now();
      const dt = Math.max(8, now - pointer.t);
      if (pointer.inside) {
        pointer.vx = ((x - pointer.x) / dt) * 16;
        pointer.vy = ((y - pointer.y) / dt) * 16;
      }
      pointer.x = x;
      pointer.y = y;
      pointer.t = now;
      pointer.inside = true;
      if (!named) return;
      let best = -1;
      let bestD = Infinity;
      for (let k = 0; k < wheels.length; k++) {
        const p = pos(wheels[k]);
        const d = Math.hypot(p.cx - x, p.hy - y);
        if (d < Math.max(14, p.s * 1.6) && d < bestD) {
          bestD = d;
          best = k;
        }
      }
      if (best >= 0) {
        const p = pos(wheels[best]);
        if (hoverRef.current !== wheels[best].idx) {
          hoverRef.current = wheels[best].idx;
          setHover({ i: wheels[best].idx, x: p.cx, y: p.hy - p.s * 1.4 });
        }
      } else if (e.pointerType === "mouse" && hoverRef.current !== null) {
        hoverRef.current = null;
        setHover(null);
      }
      if (reduced) draw();
    };
    const onLeave = () => {
      pointer.inside = false;
      pointer.vx = pointer.vy = 0;
      if (hoverRef.current !== null) {
        hoverRef.current = null;
        setHover(null);
      }
      if (reduced) draw();
    };

    let time = 0;
    const step = (dt: number) => {
      time += dt;
      const speed = Math.min(40, Math.hypot(pointer.vx, pointer.vy));
      for (const wh of wheels) {
        // 왼쪽에서 오른쪽으로 천천히 지나가는 바람 한 줄기
        const gust = Math.pow(Math.max(0, Math.sin(time * 0.45 - wh.x * 5)), 6) * 3.2;
        let target = wh.spin * (0.6 + wh.layer * 0.25) + gust;
        if (pointer.inside && speed > 0.5) {
          const p = pos(wh);
          const d = Math.hypot(p.cx - pointer.x, p.hy - pointer.y);
          const reach = 90 + speed * 8;
          if (d < reach) target += (1 - d / reach) * speed * 0.9;
        }
        // 빨리 돌 땐 금방, 느려질 땐 천천히
        const k = target > wh.spin ? 4 : 0.9;
        wh.spin += (target - wh.spin) * Math.min(1, k * dt);
        wh.angle += wh.spin * dt;
      }
      pointer.vx *= Math.exp(-6 * dt);
      pointer.vy *= Math.exp(-6 * dt);
    };

    const draw = () => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, SKY_TOP);
      g.addColorStop(1, SKY_BOTTOM);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let layer = 0; layer < 3; layer++) {
        ctx.fillStyle = HILLS[layer];
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, hillY(layer, x / w) * h);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        for (const wh of wheels) {
          if (wh.layer !== layer) continue;
          const p = pos(wh);
          drawWheel(ctx, p.cx, p.gy + p.s * 0.4, p.s, wh, named && wh.idx === hoverRef.current, [0.7, 0.88, 1][layer]);
        }
      }
    };

    resize();
    draw();
    const ro = new ResizeObserver(() => { resize(); draw(); });
    ro.observe(box);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerdown", onMove);
    el.addEventListener("pointerleave", onLeave);

    let raf = 0;
    let last = performance.now();
    let visible = true;
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    io.observe(el);
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (visible && !document.hidden) {
        step(dt);
        draw();
      }
      raf = requestAnimationFrame(loop);
    };
    if (!reduced) raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
    // 사건 목록이 바뀔 때만 다시 배치
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [named, list.length]);

  const hovered = hover && list[hover.i];

  return (
    <section
      aria-label={lang === "en" ? "Introduction" : "소개"}
      className="relative left-1/2 mb-10 w-screen -translate-x-1/2 overflow-hidden md:mb-14"
    >
      <div ref={wrap} className="relative h-[min(46rem,92svh)] min-h-[34rem] text-[#f4ecdd]">
        <canvas
          ref={canvas}
          aria-hidden
          className={`absolute inset-0 h-full w-full touch-pan-y ${hovered ? "cursor-pointer" : ""}`}
          onClick={() => {
            if (hovered && !touch) window.location.assign(`/cases/${hovered.slug}`);
          }}
        />

        <div className="pointer-events-none relative mx-auto max-w-5xl px-6 pt-10 md:pt-16">
          <Image src="/wishwind-logo-dark-480.webp" alt="Wishwind" width={480} height={160} className="mb-8 hidden h-11 w-auto md:block" />
          <h1 className="max-w-[16ch] text-[clamp(2.15rem,8.4vw,5.25rem)] font-extrabold leading-[1.08] tracking-[-0.035em] [text-wrap:balance] break-keep">
            {t.lines.map((l) => <span key={l} className="block">{l}</span>)}
          </h1>
          <p className="mt-5 max-w-[34rem] text-[15px] leading-7 text-[#c9d0e2] md:text-base md:leading-8">{t.body}</p>
          <p className="mt-4 max-w-[34rem] text-[13px] leading-6 text-[#9ea8c4]">
            {named && <>{t.count(list.length)} </>}
            {touch ? t.hintTouch : t.hintMouse}
          </p>
        </div>

        {hovered && (
          <div
            className="absolute z-10 -translate-x-1/2 -translate-y-full"
            style={{ left: Math.min(Math.max(hover.x, 110), (wrap.current?.clientWidth ?? 0) - 110), top: hover.y }}
          >
            <Link
              href={`/cases/${hovered.slug}`}
              className="block w-max max-w-[13rem] rounded-lg bg-[#f4ecdd] px-3 py-2 text-[#1d2440] shadow-[0_10px_30px_rgba(8,12,30,0.45)] outline-none focus-visible:ring-2 focus-visible:ring-[#e6b85a]"
            >
              <span className="block text-[13px] font-semibold leading-snug break-keep">{hovered.title}</span>
              <span className="mt-0.5 block text-[11px] text-[#5a6383]">{t.open}</span>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
