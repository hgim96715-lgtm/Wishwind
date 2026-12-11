"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/home/HomeLangContext";

/** 날개 4색 = 사건 기록실·실종자들의 정원·바람(노랑)·바람 브리핑 */
const BLADES = ["#c9785a", "#76a487", "#d3a654", "#7f99b2"];
/** 날개 접힌 쪽 그늘 */
const SHADE = ["#a75e44", "#5b8a6d", "#b38a3e", "#647e98"];

const COPY = {
  ko: {
    lines: ["작은 바람이 모이면,", "바람개비가 돕니다."],
    body: "지난 사건을 함께 기억하고, 실종된 사람이 돌아오기를, 같은 일이 다시 없기를 바랍니다.",
    hintMouse: "커서를 움직여 바람을 보내 보세요.",
    hintTouch: "화면을 쓸거나 바람개비를 눌러 바람을 보내 보세요.",
  },
  en: {
    lines: ["When small wishes gather,", "the windmill turns."],
    body: "We remember past incidents together, and wish for the missing to return — and for such things never to happen again.",
    hintMouse: "Move your cursor to send some wind.",
    hintTouch: "Swipe or tap the pinwheel to send some wind.",
  },
};

interface Palette {
  skyTop: string;
  skyLow: string;
  hills: [string, string, string];
  stick: string;
  cap: string;
}

/** 풍경 색은 CSS(.home-scene)에서 읽음. 스타일이 아직 안 붙었으면 테마에 맞는 기본값을 씀 */
const FALLBACK: Record<"light" | "dark", Palette> = {
  light: { skyTop: "#c9dcda", skyLow: "#f3e8cf", hills: ["#a9bf9d", "#c9d3ab", "#f1e9d6"], stick: "#8a7a60", cap: "#fff8e9" },
  dark: { skyTop: "#1b2322", skyLow: "#3a4541", hills: ["#2e3934", "#262f2b", "#1e2220"], stick: "#8c8672", cap: "#ece3d0" },
};

function readPalette(el: HTMLElement): { palette: Palette; ready: boolean } {
  const css = getComputedStyle(el);
  const v = (name: string) => css.getPropertyValue(name).trim();
  const theme = document.documentElement.dataset.theme;
  const dark = theme ? theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  const f = FALLBACK[dark ? "dark" : "light"];
  return {
    ready: v("--sky-top") !== "",
    palette: {
      skyTop: v("--sky-top") || f.skyTop,
      skyLow: v("--sky-low") || f.skyLow,
      hills: [v("--hill-back") || f.hills[0], v("--hill-mid") || f.hills[1], v("--ground") || f.hills[2]],
      stick: v("--pole") || f.stick,
      cap: v("--pin-cap") || f.cap,
    },
  };
}

/** 언덕 선의 높이. 띠(band) 안에서의 비율 (0 = 띠 위쪽) */
function hillAt(layer: number, x: number) {
  const base = [0.3, 0.52, 0.74][layer];
  const amp = [0.08, 0.07, 0.06][layer];
  const f = [1.4, 2, 2.6][layer];
  const ph = [0.6, 2.4, 4.6][layer];
  return base - amp * Math.sin(x * Math.PI * f + ph) - amp * 0.4 * Math.sin(x * Math.PI * f * 2.1 + ph * 1.6);
}

/** 먼 언덕에 작게 보이는 바람개비 몇 개 (x, 줄, 크기) */
const FAR = [
  [0.08, 0, 0.9], [0.17, 1, 1.1], [0.29, 0, 0.8], [0.41, 1, 1], [0.53, 0, 0.85], [0.66, 1, 0.95], [0.71, 0, 0.8], [0.9, 1, 1], [0.95, 0, 0.85],
] as const;

export function HomeWindField() {
  const { lang } = useLang();
  const t = COPY[lang];
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const [touch, setTouch] = useState(false);

  useEffect(() => {
    setTouch(window.matchMedia("(hover: none)").matches);
  }, []);

  useEffect(() => {
    const el = canvas.current;
    const box = section.current;
    const copy = text.current;
    if (!el || !box || !copy) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let { palette, ready } = readPalette(box);
    const refresh = () => ({ palette, ready } = readPalette(box));
    let w = 0;
    let h = 0;
    let top = 0;
    let band = 0;
    // 큰 바람개비
    const big = { x: 0, ground: 0, head: 0, r: 0, angle: 0.4, spin: 0.6 };
    let farFrom = 0; // 넓은 화면에서는 문장 뒤에 작은 바람개비를 두지 않음
    const far = FAR.map(([x, layer, size], i) => ({ x, layer, size, angle: i * 1.3, spin: 0.5 + i * 0.07 }));

    const resize = () => {
      const rect = box.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const textRect = copy.getBoundingClientRect();
      const textBottom = textRect.bottom - rect.top;
      const wide = w >= 900;
      // 넓은 화면: 언덕이 문장 옆 낮은 곳에서 시작하고 큰 바람개비는 오른쪽에 섬
      // 좁은 화면: 언덕이 문장 아래에서 시작하고 큰 바람개비는 그 언덕 위에 섬
      top = wide ? Math.max(h * 0.45, textBottom - 70) : Math.min(h * 0.66, textBottom + 8);
      band = h - top;
      big.x = wide ? w * 0.8 : w * 0.7;
      big.ground = top + hillAt(2, big.x / w) * band + 6;
      // 언덕 높이에 맞춰 크기를 정해, 날개가 문장이나 화면 아래로 넘치지 않게 함
      big.r = wide ? Math.min(150, w * 0.1, h * 0.2) : Math.min(120, w * 0.22, band * 0.3);
      big.head = wide
        ? Math.max(90 + big.r, big.ground - Math.max(big.r * 1.7, h * 0.36))
        : big.ground - Math.max(big.r * 1.5, band * 0.55);
      farFrom = wide ? 0.62 : 0;
    };

    const pointer = { x: 0, y: 0, t: 0, inside: false };
    let wind = 0;
    const blow = (amount: number) => { wind = Math.min(14, wind + amount); };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const now = performance.now();
      if (pointer.inside) {
        const dt = Math.max(8, now - pointer.t);
        const speed = Math.hypot(x - pointer.x, y - pointer.y) / dt; // px/ms
        // 바람개비에 가까울수록 바람이 세게 닿음
        const near = 1 - Math.min(1, Math.hypot(x - big.x, y - big.head) / Math.max(w, h));
        blow(speed * 1.6 * (0.35 + near));
      }
      Object.assign(pointer, { x, y, t: now, inside: true });
    };
    const onDown = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const d = Math.hypot(e.clientX - r.left - big.x, e.clientY - r.top - big.head);
      if (d < big.r * 1.3) blow(9);
      onMove(e);
    };
    const onLeave = () => { pointer.inside = false; };
    let lastScroll = window.scrollY;
    const onScroll = () => {
      blow(Math.abs(window.scrollY - lastScroll) * 0.03);
      lastScroll = window.scrollY;
    };

    let time = 0;
    const step = (dt: number) => {
      time += dt;
      // 가끔 지나가는 바람
      const gust = Math.pow(Math.max(0, Math.sin(time * 0.35)), 8) * 2.2;
      const target = 0.5 + gust + wind;
      big.spin += (target - big.spin) * Math.min(1, (target > big.spin ? 5 : 0.7) * dt);
      big.angle += big.spin * dt;
      wind *= Math.exp(-1.4 * dt);
      for (const f of far) {
        f.angle += (f.spin + gust * 0.6 + wind * 0.3) * dt;
      }
    };

    /** 종이 바람개비: 날개마다 밝은 면과 접힌 그늘 면 */
    const drawPinwheel = (cx: number, cy: number, r: number, angle: number, alpha: number, detailed: boolean) => {
      ctx.globalAlpha = alpha;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      for (let b = 0; b < 4; b++) {
        ctx.fillStyle = BLADES[b];
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.lineTo(r * 0.72, -r * 0.72);
        ctx.closePath();
        ctx.fill();
        if (detailed) {
          ctx.fillStyle = SHADE[b];
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(r * 0.72, -r * 0.72);
          ctx.quadraticCurveTo(r * 0.5, -r * 0.3, r * 0.04, -r * 0.03);
          ctx.closePath();
          ctx.fill();
        }
        ctx.rotate(Math.PI / 2);
      }
      ctx.restore();
      ctx.fillStyle = palette.cap;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(1.5, r * 0.09), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    };

    const draw = () => {
      if (!ready) refresh();
      const sky = ctx.createLinearGradient(0, 0, 0, top + band * 0.4);
      sky.addColorStop(0, palette.skyTop);
      sky.addColorStop(1, palette.skyLow);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      for (let layer = 0; layer < 3; layer++) {
        ctx.fillStyle = palette.hills[layer];
        // 수채화처럼 가장자리가 번진 한 겹을 먼저 옅게 깔고
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w + 6; x += 6) ctx.lineTo(x, top + hillAt(layer, x / w) * band - 5 - 3 * Math.sin(x * 0.031 + layer));
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w + 6; x += 6) ctx.lineTo(x, top + hillAt(layer, x / w) * band);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        // 먼 언덕의 작은 바람개비들
        for (const f of far) {
          if (f.layer !== layer || f.x < farFrom) continue;
          const s = (w < 640 ? 7 : 9) * f.size * (layer === 0 ? 0.8 : 1);
          const gy = top + hillAt(layer, f.x) * band + 2;
          ctx.globalAlpha = layer === 0 ? 0.65 : 0.85;
          ctx.strokeStyle = palette.stick;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(f.x * w, gy);
          ctx.lineTo(f.x * w, gy - s * 2.4);
          ctx.stroke();
          drawPinwheel(f.x * w, gy - s * 2.4, s, f.angle, layer === 0 ? 0.65 : 0.85, false);
        }
      }
      // 큰 바람개비 막대와 그림자
      ctx.fillStyle = "rgb(0 0 0 / 0.12)";
      ctx.beginPath();
      ctx.ellipse(big.x, big.ground, big.r * 0.4, big.r * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.stick;
      ctx.lineWidth = Math.max(3, big.r * 0.06);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(big.x, big.ground);
      ctx.lineTo(big.x, big.head);
      ctx.stroke();
      drawPinwheel(big.x, big.head, big.r, big.angle, 1, true);
    };

    resize();
    draw();
    const ro = new ResizeObserver(() => { resize(); draw(); });
    ro.observe(box);
    ro.observe(copy);
    const mo = new MutationObserver(() => { refresh(); draw(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerdown", onDown);
    box.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });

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
      mo.disconnect();
      io.disconnect();
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerdown", onDown);
      box.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section
      ref={section}
      aria-label={lang === "en" ? "Introduction" : "소개"}
      className="relative left-1/2 w-screen -translate-x-1/2 touch-pan-y overflow-hidden"
    >
      <div className="relative h-[clamp(32rem,74svh,34.5rem)] sm:h-[clamp(38rem,80svh,44rem)] min-[900px]:h-[clamp(36rem,86svh,46rem)]">
        <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />

        <div ref={text} className="pointer-events-none relative mx-auto max-w-5xl px-6 pt-24 md:pt-16">
          <Image src="/wishwind-baramong-light-480.webp" alt="Wishwind" width={480} height={209} className="brand-logo home-brand-logo mb-12 hidden h-16 w-auto md:block" />
          <h1 className="font-display text-[clamp(2.1rem,8.4vw,4.1rem)] font-extrabold leading-[1.22] tracking-[-0.02em] break-keep">
            {t.lines.map((l) => <span key={l} className="block">{l}</span>)}
          </h1>
          <p className="mt-5 max-w-[28rem] text-[0.9375rem] leading-7 text-muted md:text-[1.0625rem] md:leading-8">{t.body}</p>
          <p className="mt-3 text-[0.8125rem] text-subtle">{touch ? t.hintTouch : t.hintMouse}</p>
        </div>
      </div>
    </section>
  );
}
