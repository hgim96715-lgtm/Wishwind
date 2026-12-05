import { locale as rootLocale } from "next/root-params";
import { defaultLocale, hasLocale, type Locale } from "./config";
import { dictionaryFor } from "./dictionary";

/** 서버 컴포넌트 어디서든: 지금 페이지의 언어 (app/[locale]의 값) */
export async function getLocale(): Promise<Locale> {
  try {
    const value = await rootLocale();
    return value && hasLocale(value) ? value : defaultLocale;
  } catch {
    return defaultLocale;
  }
}

/** 서버 컴포넌트에서 쓰는 사전 */
export async function getT() {
  const locale = await getLocale();
  return { t: dictionaryFor(locale), locale };
}
