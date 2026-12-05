"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/i18n/client";
import { localizePath, stripLocale } from "@/i18n/config";

export type Lang = "ko" | "en";

const LANG_KEY = "ww-lang";

interface LangCtxValue {
  lang: Lang;
  toggle: () => void;
  failures: string[];
  setFailure: (key: string, failed: boolean) => void;
}

const LangCtx = createContext<LangCtxValue>({ lang: "ko", toggle: () => {}, failures: [], setFailure: () => {} });

/**
 * 언어는 이제 주소로 정함 (/en…이면 영어). 이 Provider는 홈 연결 오류 표시(failures)만 맡고,
 * 언어 바꾸기는 같은 화면의 다른 언어 주소로 이동함
 */
export function HomeLangProvider({ children }: { children: ReactNode }) {
  const lang = useLocale();
  const router = useRouter();
  const [failures, setFailures] = useState<string[]>([]);
  const setFailure = useCallback((key: string, failed: boolean) => {
    setFailures((current) => failed ? current.includes(key) ? current : [...current, key] : current.filter((value) => value !== key));
  }, []);

  const toggle = () => {
    const next: Lang = lang === "ko" ? "en" : "ko";
    try { localStorage.setItem(LANG_KEY, next); } catch {}
    const body = JSON.stringify({ path: window.location.pathname, event: "language_switch", language: next });
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/pageview", blob)) {
      void fetch("/api/pageview", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
    }
    const here = stripLocale(window.location.pathname) + window.location.search + window.location.hash;
    router.push(localizePath(here, next));
  };

  return <LangCtx.Provider value={{ lang, toggle, failures, setFailure }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);
