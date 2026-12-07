"use client";

import { useEffect, useState } from "react";
import { LuGlobe, LuX } from "react-icons/lu";
import { useLang } from "@/components/home/HomeLangContext";
import { useT } from "@/i18n/client";

const HINT_KEY = "ww-lang-hint-seen";

/**
 * 머리말 언어 칩. 갈 언어를 짧게 적음 (한국어 화면 → EN, 영어 화면 → 한국어).
 * 한국어 화면에 브라우저 언어가 한국어가 아닌 사람이 처음 오면 칩 아래에 'Read in English' 말풍선을 한 번 띄움
 * (메뉴 안에 숨어 있으면 한국어를 못 읽는 사람이 찾을 수 없음)
 */
export function LangSwitch() {
  const { lang, toggle } = useLang();
  const { t } = useT();
  const [hint, setHint] = useState(false);

  useEffect(() => {
    if (lang !== "ko") return;
    try {
      if (localStorage.getItem(HINT_KEY)) return;
      const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (!langs.some((l) => l?.toLowerCase().startsWith("ko"))) setHint(true);
    } catch {}
  }, [lang]);

  const dismiss = () => {
    setHint(false);
    try { localStorage.setItem(HINT_KEY, "1"); } catch {}
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => { dismiss(); toggle(); }}
        aria-label={t.nav.switchLangLabel}
        lang={lang === "ko" ? "en" : "ko"}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface/80 px-3 text-[0.8125rem] font-semibold text-foreground backdrop-blur-sm transition-colors hover:border-ink-faint hover:bg-surface"
      >
        <LuGlobe aria-hidden className="size-3.5 text-jade-ink" />
        {t.nav.langChip}
      </button>
      {hint && (
        <div role="status" className="absolute right-0 top-[calc(100%+10px)] z-30 flex w-max items-center gap-1 rounded-lg bg-foreground py-1.5 pl-3 pr-1 text-[0.8125rem] font-semibold text-background shadow-[0_8px_20px_-8px_rgb(0_0_0/0.5)]">
          <span aria-hidden className="absolute -top-1.5 right-5 size-3 rotate-45 bg-foreground" />
          <button type="button" onClick={() => { dismiss(); toggle(); }} lang="en" className="relative">
            {t.nav.langHint} →
          </button>
          <button type="button" onClick={dismiss} aria-label={t.nav.langHintClose} className="relative inline-flex size-6 items-center justify-center rounded-full opacity-70 hover:opacity-100">
            <LuX aria-hidden className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
