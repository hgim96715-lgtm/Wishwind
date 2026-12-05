"use client";

import { createContext, useContext, type ReactNode } from "react";
import { defaultLocale, type Locale } from "@/i18n/config";
import { dictionaryFor } from "@/i18n/dictionary";

const LocaleContext = createContext<Locale>(defaultLocale);

/** app/[locale]/layout에서 지금 언어를 내려 줌 (주소를 읽지 않아 정적 화면을 깨지 않음) */
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

/** 클라이언트 컴포넌트에서 지금 언어 */
export function useLocale(): Locale {
  return useContext(LocaleContext);
}

export function useT() {
  const locale = useLocale();
  return { t: dictionaryFor(locale), locale };
}
