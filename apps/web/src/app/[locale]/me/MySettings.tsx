"use client";

import { ThemeToggle } from "@/components/common/ThemeToggle";
import { FontSizeToggle } from "@/components/common/FontSizeToggle";
import { useLang } from "@/components/home/HomeLangContext";

/** 마이페이지 설정: 화면(밤), 언어, 글자 크기. 로그인 없이도 이 기기에 기억됨 */
export function MySettings() {
  const { lang, toggle } = useLang();
  const en = lang === "en";
  return (
    <section className="me-group" aria-labelledby="me-settings">
      <h2 id="me-settings" className="me-group__h">{en ? "Settings" : "설정"}</h2>
      <div className="me-list">
        <div className="me-row"><ThemeToggle label /></div>
        <div className="me-row">
          <span className="text-sm font-semibold">{en ? "Language" : "언어"}</span>
          <div role="radiogroup" aria-label={en ? "Language" : "언어"} className="me-seg">
            {(["ko", "en"] as const).map((l) => (
              <button key={l} type="button" role="radio" aria-checked={lang === l} lang={l} onClick={() => { if (lang !== l) toggle(); }}>
                {l === "ko" ? "한국어" : "English"}
              </button>
            ))}
          </div>
        </div>
        <div className="me-row"><div className="w-full"><FontSizeToggle /></div></div>
      </div>
    </section>
  );
}
