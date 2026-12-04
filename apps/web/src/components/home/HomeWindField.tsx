"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/home/HomeLangContext";

export interface WindCase {
  slug: string;
  title: string;
}

/** 바람개비 날개 4색 = 방 색(사건방·실종자들의 정원·브리핑룸)과 사건이 바꾼 것들 */
const BLADES = ["#e0805c", "#4fae9f", "#e3b04f", "#6f97cf"];
const DECOR_COUNT = 40;

const COPY = {
  ko: {
    lines: ["작은 바람이 모이면,", "바람개비가 돕니다."],
    body: "지난 사건을 함께 기억하고, 실종된 사람이 돌아오기를, 같은 일이 다시 없기를 바랍니다.",
    all: (n: number) => `바람개비 하나가 사건 하나예요. 지금 ${n}개가 돌고 있어요.`,
    some: (shown: number, total: number) => `바람개비 하나가 사건 하나예요. 최근 사건 ${shown}건이 돌고 있고, 전체 ${total}건은 사건방에 있어요.`,
    hintMouse: "커서로 바람을 보내거나, 바람개비를 눌러 사건을 열어 보세요.",
    hintTouch: "언덕을 옆으로 쓸어 바람을 보내거나, 바람개비를 눌러 보세요.",
    open: "사건 열기",
  },
  en: {
    lines: ["When small wishes gather,", "the windmill turns."],
    body: "We remember past incidents together, and wish for the missing to return — and for such things never to happen again.",
    all: (n: number) => `Each pinwheel is one case. ${n} are turning now.`,
    some: (shown: number, total: number) => `Each pinwheel is one case. The latest ${shown} are turning here; all ${total} are in Case Files.`,
    hintMouse: "Move your cursor to send wind, or click a pinwheel to open its case.",
    hintTouch: "Swipe across the hill to send wind, or tap a pinwheel.",
    open: "Open case",
  },
};

interface Palette {
  skyTop: string;
  skyLow: string;
  hills: [string, string, string];
  stick: string;
  cap: string;
  highlight: string;
}

interface Wheel {
  x: number; // 0~1
  layer: 0 | 1 | 2; // 0 뒤 ~ 2 앞
  lift: number; // 막대 길이 (날개 크기의 배수)
  size: number;
  color: number;
  angle: number;
  spin: number; // rad/s
  idx: number; // 사건 인덱스, 장식이면 -1
}

/** 같은 사건은 늘 같은 자리·모양이 되도록 쓰는 간단한 해시 */
const hash = (n: number, salt: number) => {
  const v = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** 앞줄을 적게, 뒷줄을 많게: 원근감 */
const LAYER_OF = [0, 1, 0, 2, 0, 1, 0, 1, 2, 1] as const;
const LAYER_SCALE = [0.58, 0.8, 1.05];
const LAYER_ALPHA = [0.78, 0.92, 1];

/** 언덕 선의 높이. 띠(band) 안에서의 비율 (0 = 띠 위쪽) */
function hillAt(layer: number, x: number) {
  const base = [0.14, 0.4, 0.68][layer];
  const amp = [0.08, 0.07, 0.06][layer];
  const f = [1.7, 2.4, 3.1][layer];
  const ph = [0.6, 2.4, 4.2][layer];
  return base - amp * Math.sin(x * Math.PI * f + ph) - amp * 0.45 * Math.sin(x * Math.PI * f * 2.2 + ph * 1.6);
}

function layout(count: number, named: boolean): Wheel[] {
  const perLayer: number[][] = [[], [], []];
  for (let i = 0; i < count; i++) perLayer[LAYER_OF[i % LAYER_OF.length]].push(i);
  const wheels: Wheel[] = [];
  perLayer.forEach((ids, layer) => {
    ids.forEach((i, j) => {
      wheels.push({
        // 줄마다 고르게 펼친 뒤 조금씩 흔들어 둠
        x: (j + 0.5 + (hash(i, 1) - 0.5) * 0.7) / ids.length,
        layer: layer as 0 | 1 | 2,
        lift: 1.7 + hash(i, 2) * 1.3,
        size: 0.85 + hash(i, 3) * 0.3,
        color: i % BLADES.length,
        angle: hash(i, 4) * Math.PI * 2,
        spin: 0.35 + hash(i, 5) * 0.45,
        idx: named ? i : -1,
      });
    });
  });
  return wheels.sort((a, b) => a.layer - b.layer);
}

/** 풍경 색은 CSS(.home-scene)에서 읽음. 스타일이 아직 안 붙었으면 테마에 맞는 기본값을 씀 */
const FALLBACK = {
  light: { skyTop: "#c3d2ea", skyLow: "#f7e5cf", hills: ["#b0c1de", "#d0daec", "#eef1f7"], stick: "rgba(29,36,64,0.32)", cap: "#ffffff", highlight: "#1b2240" },
  dark: { skyTop: "#141d38", skyLow: "#39456e", hills: ["#2a375e", "#1f2a4c", "#161d37"], stick: "rgba(214,222,240,0.42)", cap: "#f4ecdd", highlight: "#f1ebe0" },
} as const;

function readPalette(el: HTMLElement): { palette: Palette; ready: boolean } {
  const css = getComputedStyle(el);
  const v = (name: string) => css.getPropertyValue(name).trim();
  const theme = document.documentElement.dataset.theme;
  const dark = theme ? theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  const f = dark ? FALLBACK.dark : FALLBACK.light;
  const ready = v("--sky-top") !== "";
  return {
    ready,
    palette: {
      skyTop: v("--sky-top") || f.skyTop,
      skyLow: v("--sky-low") || f.skyLow,
      hills: [v("--hill-back") || f.hills[0], v("--hill-mid") || f.hills[1], v("--ground") || f.hills[2]],
      stick: v("--stick") || f.stick,
      cap: v("--pin-cap") || f.cap,
      highlight: v("--foreground") || f.highlight,
    },
  };
}

export function HomeWindField({ items }: { items: WindCase[] }) {
  const { lang } = useLang();
  const t = COPY[lang];
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const hoverRef = useRef<number | null>(null);
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null);
  const [touch, setTouch] = useState(false);
  const [shown, setShown] = useState(items.length);
  const named = items.length > 0;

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
    let wheels: Wheel[] = [];
    let w = 0;
    let h = 0;
    let top = 0; // 언덕 띠가 시작하는 높이
    let band = 0;
    let unit = 10;

    const resize = () => {
      const r = box.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // 문장이 끝나는 곳 바로 아래부터 언덕이 시작해 빈 하늘이 길게 남지 않게 함
      top = Math.min(h * 0.62, copy.getBoundingClientRect().bottom - r.top + (w < 640 ? 12 : 4));
      band = h - top;
      unit = w < 640 ? 11 : Math.min(15, Math.max(9, (w / 1200) * 12.5));
      // 화면 크기에 맞는 개수만 세움 (좁은 화면에 다 세우면 점처럼 보임)
      const capacity = Math.round((w * band) / (w < 640 ? 2600 : 1500));
      const count = named ? Math.min(items.length, Math.max(24, capacity)) : DECOR_COUNT;
      if (count !== wheels.length || wheels.length === 0) wheels = layout(count, named);
      setShown(named ? count : 0);
    };

    const pos = (wh: Wheel) => {
      const s = unit * wh.size * LAYER_SCALE[wh.layer];
      const cx = wh.x * w;
      const gy = top + hillAt(wh.layer, wh.x) * band + s * 0.5;
      return { s, cx, gy, hy: gy - s * wh.lift };
    };

    const pointer = { x: 0, y: 0, vx: 0, vy: 0, t: 0, inside: false };
    const pick = (x: number, y: number, touchHit: boolean) => {
      let best = -1;
      let bestD = Infinity;
      for (let k = 0; k < wheels.length; k++) {
        const p = pos(wheels[k]);
        const d = Math.hypot(p.cx - x, p.hy - y);
        if (d < Math.max(touchHit ? 24 : 14, p.s * 1.5) && d < bestD) {
          bestD = d;
          best = k;
        }
      }
      return best;
    };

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
      Object.assign(pointer, { x, y, t: now, inside: true });
      if (!named) return;
      const best = pick(x, y, e.pointerType !== "mouse");
      if (best >= 0) {
        const p = pos(wheels[best]);
        if (hoverRef.current !== wheels[best].idx) {
          hoverRef.current = wheels[best].idx;
          setHover({ i: wheels[best].idx, x: p.cx, y: p.hy - p.s * 1.5 });
        }
      } else if (e.pointerType === "mouse" && hoverRef.current !== null) {
        hoverRef.current = null;
        setHover(null);
      }
      if (reduced) draw();
    };
    const onLeave = (e: PointerEvent) => {
      pointer.inside = false;
      pointer.vx = pointer.vy = 0;
      if (e.pointerType === "mouse" && hoverRef.current !== null) {
        hoverRef.current = null;
        setHover(null);
        if (reduced) draw();
      }
    };

    let time = 0;
    const step = (dt: number) => {
      time += dt;
      const speed = Math.min(40, Math.hypot(pointer.vx, pointer.vy));
      for (const wh of wheels) {
        // 왼쪽에서 오른쪽으로 가끔 지나가는 바람 한 줄기
        const gust = Math.pow(Math.max(0, Math.sin(time * 0.42 - wh.x * 4.5)), 6) * 3;
        let target = 0.35 + wh.layer * 0.12 + gust;
        if (pointer.inside && speed > 0.5) {
          const p = pos(wh);
          const d = Math.hypot(p.cx - pointer.x, p.hy - pointer.y);
          const reach = 80 + speed * 8;
          if (d < reach) target += (1 - d / reach) * speed * 0.9;
        }
        // 바람을 받으면 금방 빨라지고, 멈출 때는 천천히
        wh.spin += (target - wh.spin) * Math.min(1, (target > wh.spin ? 4 : 0.8) * dt);
        wh.angle += wh.spin * dt;
      }
      pointer.vx *= Math.exp(-6 * dt);
      pointer.vy *= Math.exp(-6 * dt);
    };

    const drawWheel = (wh: Wheel, hi: boolean) => {
      const { s, cx, gy, hy } = pos(wh);
      ctx.globalAlpha = LAYER_ALPHA[wh.layer];
      ctx.strokeStyle = hi ? palette.highlight : palette.stick;
      ctx.lineWidth = Math.max(1, s * 0.13);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx, gy);
      ctx.lineTo(cx, hy);
      ctx.stroke();
      const r = hi ? s * 1.35 : s;
      ctx.save();
      ctx.translate(cx, hy);
      ctx.rotate(wh.angle);
      for (let b = 0; b < 4; b++) {
        ctx.fillStyle = BLADES[(wh.color + b) % BLADES.length];
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.quadraticCurveTo(r * 0.85, -r * 0.95, r * 0.62, -r * 0.16);
        ctx.closePath();
        ctx.fill();
        ctx.rotate(Math.PI / 2);
      }
      ctx.restore();
      ctx.fillStyle = palette.cap;
      ctx.beginPath();
      ctx.arc(cx, hy, Math.max(1.3, r * 0.15), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    };

    const draw = () => {
      // 스타일시트가 늦게 붙는 경우(개발 서버·느린 네트워크) 붙은 뒤 색을 다시 읽음
      if (!ready) refresh();
      const sky = ctx.createLinearGradient(0, 0, 0, top + band * 0.5);
      sky.addColorStop(0, palette.skyTop);
      sky.addColorStop(1, palette.skyLow);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      for (let layer = 0; layer < 3; layer++) {
        ctx.fillStyle = palette.hills[layer];
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w + 6; x += 6) ctx.lineTo(x, top + hillAt(layer, x / w) * band);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        for (const wh of wheels) if (wh.layer === layer) drawWheel(wh, named && wh.idx === hoverRef.current);
      }
    };

    resize();
    draw();
    const ro = new ResizeObserver(() => { resize(); draw(); });
    ro.observe(box);
    ro.observe(copy);
    // 화면 테마를 바꾸면 풍경 색도 바로 바꿈
    const mo = new MutationObserver(() => { refresh(); draw(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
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
      mo.disconnect();
      io.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
    // 사건 목록이 바뀔 때만 다시 배치
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [named, items.length]);

  const hovered = hover ? items[hover.i] : undefined;
  const width = section.current?.clientWidth ?? 0;

  return (
    <section
      ref={section}
      aria-label={lang === "en" ? "Introduction" : "소개"}
      className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden"
    >
      <div className="relative h-[max(38rem,min(52rem,94svh))] md:h-[max(42rem,min(54rem,100svh))]">
        <canvas
          ref={canvas}
          aria-hidden
          className={`absolute inset-0 h-full w-full touch-pan-y ${hovered ? "cursor-pointer" : ""}`}
          onClick={() => {
            if (hovered && !touch) window.location.assign(`/cases/${hovered.slug}`);
          }}
        />

        <div ref={text} className="pointer-events-none relative mx-auto max-w-5xl px-6 pt-24 md:pt-16">
          <Image src="/wishwind-logo-light-480.webp" alt="Wishwind" width={480} height={160} className="brand-logo home-brand-logo mb-14 hidden h-12 w-auto md:block" />
          <h1 className="max-w-[15ch] text-[clamp(2.35rem,10vw,5.6rem)] font-extrabold leading-[1.06] tracking-[-0.04em] break-keep">
            {t.lines.map((l) => <span key={l} className="block">{l}</span>)}
          </h1>
          <p className="mt-5 max-w-[30rem] text-[15px] leading-7 text-muted md:mt-6 md:text-[17px] md:leading-8">{t.body}</p>
          {named && (
            <p className="mt-4 max-w-[30rem] text-[13px] leading-6 text-subtle">
              {shown >= items.length ? t.all(items.length) : t.some(shown, items.length)}
              <span className="block">{touch ? t.hintTouch : t.hintMouse}</span>
            </p>
          )}
        </div>

        {hovered && hover && (
          <div
            className="absolute z-10 -translate-x-1/2 -translate-y-full"
            style={{ left: Math.min(Math.max(hover.x, 120), Math.max(120, width - 120)), top: hover.y }}
          >
            <Link
              href={`/cases/${hovered.slug}`}
              className="block w-max max-w-[14rem] rounded-xl bg-foreground px-3.5 py-2.5 text-background shadow-[0_12px_30px_rgb(10_14_32/0.35)] outline-none focus-visible:ring-2 focus-visible:ring-[#e3b04f]"
            >
              <span className="block text-[13px] font-semibold leading-snug break-keep">{hovered.title}</span>
              <span className="mt-0.5 block text-[11px] opacity-70">{t.open}</span>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
