"use client";
import { useRef, useState } from "react";
import { LuArrowLeft, LuArrowRight } from "react-icons/lu";

export function CardStorySlides({ slides }: { slides: { url: string; alt: string }[] }) {
  const [index, setIndex] = useState(0);
  const start = useRef<number | null>(null);
  const go = (n: number) => setIndex(Math.max(0, Math.min(slides.length - 1, n)));
  return <section aria-label="카드뉴스 넘겨 보기" className="mx-auto max-w-xl">
    <div className="overflow-hidden rounded-2xl border border-line bg-surface" onTouchStart={(e) => { start.current = e.touches[0]?.clientX ?? null; }} onTouchEnd={(e) => { if (start.current === null) return; const dx = e.changedTouches[0].clientX - start.current; if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1)); start.current = null; }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={slides[index].url} alt={slides[index].alt} className="h-auto w-full" />
    </div>
    <div className="mt-4 flex items-center justify-between gap-3"><button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-line px-4 text-sm font-semibold disabled:opacity-35"><LuArrowLeft aria-hidden /> 이전</button><p aria-live="polite" className="text-sm tabular-nums text-muted">{index + 1} / {slides.length}</p><button type="button" onClick={() => go(index + 1)} disabled={index === slides.length - 1} className="inline-flex min-h-11 items-center gap-1 rounded-full bg-jade-deep px-4 text-sm font-semibold text-white disabled:opacity-35">다음 <LuArrowRight aria-hidden /></button></div>
  </section>;
}
