import type { Metadata } from "next";
import { localizePath, type Locale } from "./config";

/** 페이지 메타데이터: 지금 언어의 대표 주소(canonical)와 다른 언어 주소(hreflang)를 함께 넣음 */
export function pageMeta(locale: Locale, path: string, meta: { title: string; description: string }): Metadata {
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: localizePath(path, locale),
      languages: { ko: localizePath(path, "ko"), en: localizePath(path, "en"), "x-default": localizePath(path, "ko") },
    },
  };
}
