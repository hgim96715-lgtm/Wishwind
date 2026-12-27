import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME, SITE_NAME_KO, SITE_TITLE_NAME } from "@/lib/site";
import type { Locale } from "@/i18n/config";

const EN_DESCRIPTION =
  "Wishwind remembers past crimes and missing-person cases, and keeps the faces of people still missing in view, until they come home.";

const ICONS: MetadataRoute.Manifest["icons"] = [
  { src: "/images/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
  { src: "/images/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  { src: "/images/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
];

/** 홈 화면 추가(PWA)용 매니페스트. 한국어는 /manifest.webmanifest, 영어는 /manifest-en.webmanifest */
export function buildManifest(locale: Locale): MetadataRoute.Manifest {
  const en = locale === "en";
  return {
    id: en ? "/en" : "/",
    name: en ? SITE_NAME : SITE_TITLE_NAME,
    short_name: en ? SITE_NAME : SITE_NAME_KO,
    description: en ? EN_DESCRIPTION : SITE_DESCRIPTION,
    lang: en ? "en" : "ko",
    start_url: en ? "/en" : "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f0e3",
    theme_color: "#c9dcda",
    icons: ICONS,
    shortcuts: en
      ? [
          { name: "Case files", short_name: "Cases", url: "/en/cases" },
          { name: "Today's briefing", short_name: "Briefing", url: "/en/briefing" },
        ]
      : [
          { name: "사건 기록", short_name: "사건", url: "/cases" },
          { name: "오늘의 브리핑", short_name: "브리핑", url: "/briefing" },
        ],
  };
}
