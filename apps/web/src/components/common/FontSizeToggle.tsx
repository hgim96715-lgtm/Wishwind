"use client";

import { useEffect, useState } from "react";
import { FONT_KEY } from "@/lib/theme";
import { useLocale } from "@/i18n/client";

const LEVELS = ["0", "1", "2"] as const;
type Level = (typeof LEVELS)[number];
const SIZES: Record<Level, string> = { "0": "", "1": "112.5%", "2": "125%" };

/**
 * 글자 크기 버튼: 누를 때마다 기본 → 크게 → 아주 크게 → 기본.
 * 사이트 글자가 대부분 rem이라 html 기준 크기만 바꾸면 전체가 같이 커짐 (globals.css의 html[data-font])
 */
export function FontSizeToggle() {
  const en = useLocale() === "en";
  const [level, setLevel] = useState<Level>("0");
  useEffect(() => {
    const now = document.documentElement.dataset.font;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (now === "1" || now === "2") setLevel(now);
  }, []);

  const next = () => {
    const value = LEVELS[(LEVELS.indexOf(level) + 1) % LEVELS.length];
    setLevel(value);
    // CSS 파일을 거치지 않고 html에 바로 적용 (스타일 캐시와 상관없이 즉시 바뀜)
    const html = document.documentElement;
    if (value === "0") { delete html.dataset.font; html.style.removeProperty("font-size"); }
    else { html.dataset.font = value; html.style.fontSize = SIZES[value]; }
    try { if (value === "0") localStorage.removeItem(FONT_KEY); else localStorage.setItem(FONT_KEY, value); } catch {}
  };

  const names = en ? ["Default", "Large", "Extra large"] : ["기본", "크게", "아주 크게"];
  const current = Number(level);
  return (
    <button
      type="button"
      onClick={next}
      aria-label={en ? `Text size: ${names[current]}. Tap to change` : `글자 크기: ${names[current]}. 눌러서 바꾸기`}
      title={en ? "Text size" : "글자 크기"}
      className="inline-flex h-8 items-center gap-1 rounded-full border border-line bg-surface/80 px-2.5 text-foreground backdrop-blur-sm transition-colors hover:border-ink-faint hover:bg-surface"
    >
      <span aria-hidden className="font-display font-extrabold leading-none" style={{ fontSize: 13 }}>{en ? "A" : "가"}</span>
      <span aria-hidden className="font-display font-extrabold leading-none" style={{ fontSize: 17 }}>{en ? "A" : "가"}</span>
      <span aria-hidden className="ml-0.5 flex gap-0.5">
        {LEVELS.map((l, i) => <span key={l} className={`size-1 rounded-full ${i <= current ? "bg-jade-ink" : "bg-line"}`} />)}
      </span>
    </button>
  );
}
