"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { LuArrowLeft, LuArrowRight } from "react-icons/lu";

/**
 * 카드뉴스 넘겨 보기: 지금 장 뒤로 다음 장들이 살짝 비껴 겹쳐 보이는 카드 더미.
 * 옆으로 밀거나 화살표·키보드(←→)로 넘김
 */
export function CardStorySlides({ slides, en = false }: { slides: { url: string; alt: string }[]; en?: boolean }) {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const start = useRef<number | null>(null);
  const reduced = useReducedMotion() ?? false;
  const go = (n: number) => {
    const next = Math.max(0, Math.min(slides.length - 1, n));
    if (next === index) return;
    setDir(next > index ? 1 : -1);
    setIndex(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const behind = slides.slice(index + 1, index + 3);

  return (
    <section aria-label={en ? "Card story slides" : "카드뉴스 넘겨 보기"} aria-roledescription="carousel" className="mx-auto w-full min-w-0 max-w-md overflow-x-clip">
      <div
        className="relative aspect-[4/5] select-none"
        onTouchStart={(e) => { start.current = e.touches[0]?.clientX ?? null; }}
        onTouchEnd={(e) => {
          if (start.current === null) return;
          const dx = e.changedTouches[0].clientX - start.current;
          if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
          start.current = null;
        }}
      >
        {/* 뒤에 겹친 다음 장들 */}
        {behind.map((s, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${s.url}-${index + i + 1}`}
            src={s.url}
            alt=""
            aria-hidden
            className="absolute inset-0 h-full w-full rounded-2xl object-cover opacity-90 shadow-[0_12px_28px_-16px_rgb(40_30_15/0.5)] transition-transform duration-500"
            style={{ transform: `translate(${(i + 1) * 10}px, ${(i + 1) * 6}px) rotate(${(i + 1) * 2.5}deg)`, zIndex: 2 - i }}
          />
        ))}
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.img
            key={index}
            src={slides[index].url}
            alt={slides[index].alt}
            custom={dir}
            className="absolute inset-0 z-10 h-full w-full rounded-2xl object-cover shadow-[0_22px_40px_-20px_rgb(40_30_15/0.6)]"
            initial={reduced ? { opacity: 0 } : { x: dir * 60, rotate: dir * 4, opacity: 0 }}
            animate={{ x: 0, rotate: 0, opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { x: -dir * 120, rotate: -dir * 8, opacity: 0 }}
            transition={{ duration: reduced ? 0.15 : 0.45, ease: [0.22, 1, 0.36, 1] }}
            draggable={false}
          />
        </AnimatePresence>
      </div>

      <div className="mt-8 flex items-center justify-between gap-3">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label={en ? "Previous card" : "이전 장"} className="inline-flex size-11 items-center justify-center rounded-full bg-surface transition-colors hover:bg-foreground hover:text-background disabled:opacity-30 disabled:hover:bg-surface disabled:hover:text-foreground">
          <LuArrowLeft aria-hidden className="size-5" />
        </button>
        <div className="flex min-w-0 flex-wrap items-center justify-center gap-1.5" aria-live="polite">
          {slides.map((s, i) => (
            <button key={i} type="button" onClick={() => go(i)} aria-label={en ? `Card ${i + 1}` : `${i + 1}번째 장`} aria-current={i === index} className="flex h-6 items-center">
              <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === index ? "w-6 bg-foreground" : "w-1.5 bg-line"}`} />
            </button>
          ))}
          <span className="sr-only">{en ? `Card ${index + 1} of ${slides.length}` : `${slides.length}장 중 ${index + 1}번째`}</span>
        </div>
        <button type="button" onClick={() => go(index + 1)} disabled={index === slides.length - 1} aria-label={en ? "Next card" : "다음 장"} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-90 disabled:opacity-30">
          <LuArrowRight aria-hidden className="size-5" />
        </button>
      </div>
    </section>
  );
}
