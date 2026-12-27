import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME_KO, SITE_TITLE_NAME } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: SITE_TITLE_NAME,
    short_name: SITE_NAME_KO,
    description: SITE_DESCRIPTION,
    lang: "ko",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f0e3",
    theme_color: "#c9dcda",
    icons: [
      { src: "/images/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/images/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/images/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "사건 기록", short_name: "사건", url: "/cases" },
      { name: "오늘의 브리핑", short_name: "브리핑", url: "/briefing" },
    ],
  };
}
