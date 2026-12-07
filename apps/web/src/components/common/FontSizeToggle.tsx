"use client";

import { useEffect, useState } from "react";
import { FONT_KEY } from "@/lib/theme";
import { useLocale } from "@/i18n/client";

const LEVELS = ["0", "1", "2"] as const;
type Level = (typeof LEVELS)[number];
const SIZES: Record<Level, string> = { "0": "", "1": "112.5%", "2": "125%" };

export function FontSizeToggle() {
  const en = useLocale() === "en";
  const [level, setLevel] = useState<Level>("0");
  useEffect(() => {
    const now = document.documentElement.dataset.font;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (now === "1" || now === "2") setLevel(now);
  }, []);

  const pick = (value: Level) => {
    setLevel(value);
    const html = document.documentElement;
    if (value === "0") { delete html.dataset.font; html.style.removeProperty("font-size"); }
    else { html.dataset.font = value; html.style.fontSize = SIZES[value]; }
    try { if (value === "0") localStorage.removeItem(FONT_KEY); else localStorage.setItem(FONT_KEY, value); } catch {}
  };

  const names = en ? ["Default", "Large", "Extra large"] : ["기본", "크게", "아주 크게"];
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-semibold text-foreground">{en ? "Text size" : "글자 크기"}</span>
      <div role="radiogroup" aria-label={en ? "Text size" : "글자 크기"} className="inline-flex rounded-full border border-line bg-background p-0.5">
        {LEVELS.map((l, i) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={level === l}
            aria-label={names[i]}
            onClick={() => pick(l)}
            className={`inline-flex h-8 min-w-9 items-center justify-center rounded-full px-2 font-display font-extrabold leading-none transition-colors ${level === l ? "bg-foreground text-background" : "text-muted hover:text-foreground"}`}
            style={{ fontSize: [13, 16, 19][i] }}
          >
            {en ? "A" : "가"}
          </button>
        ))}
      </div>
    </div>
  );
}
