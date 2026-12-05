/**
 * 사이트 언어. 한국어는 지금 주소 그대로(/cases), 영어는 앞에 /en을 붙임(/en/cases).
 * 실제 페이지 파일은 app/[locale] 아래에 있고, proxy가 접두어 없는 주소를 /ko로 몰래 바꿔 보여 줌
 */
export const locales = ["ko", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ko";

export const hasLocale = (value: string): value is Locale => (locales as readonly string[]).includes(value);

/** 주소에서 언어 접두어를 뗌: "/en/cases" → "/cases", "/en" → "/" */
export function stripLocale(path: string) {
  if (path === "/en" || path === "/ko") return "/";
  if (path.startsWith("/en/") || path.startsWith("/ko/")) return path.slice(3);
  return path;
}

/** 지금 주소가 어느 언어인지 */
export function localeFromPath(path: string | null | undefined): Locale {
  return path === "/en" || path?.startsWith("/en/") || path?.startsWith("/en?") || path?.startsWith("/en#") ? "en" : "ko";
}

/** 사이트 안 주소를 그 언어의 주소로: ("/cases", "en") → "/en/cases". 바깥 주소·#·mailto 등은 그대로 */
export function localizePath(path: string, locale: Locale) {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const bare = stripLocale(path);
  if (bare.startsWith("/api/") || bare.startsWith("/admin") || bare.startsWith("/images/")) return bare;
  if (locale === defaultLocale) return bare;
  if (bare === "/") return "/en";
  if (bare.startsWith("/?") || bare.startsWith("/#")) return `/en${bare.slice(1)}`;
  return `/en${bare}`;
}
