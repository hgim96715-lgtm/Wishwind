"use client";

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";

export type Lang = "ko" | "en";

const LANG_KEY = "ww-lang";

interface LangCtxValue {
  lang: Lang;
  toggle: () => void;
  failures: string[];
  setFailure: (key: string, failed: boolean) => void;
}

const LangCtx = createContext<LangCtxValue>({ lang: "ko", toggle: () => {}, failures: [], setFailure: () => {} });

export function HomeLangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("ko");
  const [failures, setFailures] = useState<string[]>([]);
  const setFailure = useCallback((key: string, failed: boolean) => {
    setFailures((current) => failed ? current.includes(key) ? current : [...current, key] : current.filter((value) => value !== key));
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved === "ko" || saved === "en") setLang(saved);
    } catch {}
  }, []);

  const toggle = () => {
    const next: Lang = lang === "ko" ? "en" : "ko";
    setLang(next);
    try { localStorage.setItem(LANG_KEY, next); } catch {}
    const body = JSON.stringify({ path: window.location.pathname, event: "language_switch", language: next });
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/pageview", blob)) {
      void fetch("/api/pageview", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
    }
  };

  return <LangCtx.Provider value={{ lang, toggle, failures, setFailure }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);
