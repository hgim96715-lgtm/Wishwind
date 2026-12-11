"use client";

import { useEffect, useState } from "react";
import { LuX } from "react-icons/lu";
import { useLang } from "@/components/home/HomeLangContext";

const HINT_KEY = "ww-lang-hint-seen";

/**
 * 머리말에서 언어 칩을 뺀 대신: 한국어 화면에 한국어를 쓰지 않는 브라우저로 처음 온 사람에게만
 * 'Read in English' 말풍선을 한 번 보여 줌 (언어 설정은 MY 페이지)
 */
export function LangNudge() {
  const { lang, toggle } = useLang();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (lang !== "ko") return;
    try {
      if (localStorage.getItem(HINT_KEY)) return;
      const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (!langs.some((l) => l?.toLowerCase().startsWith("ko"))) setShow(true);
    } catch {}
  }, [lang]);
  if (!show) return null;
  const dismiss = () => { setShow(false); try { localStorage.setItem(HINT_KEY, "1"); } catch {} };
  return (
    <div role="status" className="hv2-nudge">
      <button type="button" lang="en" onClick={() => { dismiss(); toggle(); }}>Read in English →</button>
      <button type="button" aria-label="Close" onClick={dismiss}><LuX aria-hidden /></button>
    </div>
  );
}
