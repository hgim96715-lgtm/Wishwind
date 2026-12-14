import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { API_URL } from "@/lib/cases/api";
import type { CaseListResponse } from "@/lib/cases/types";
import { localizePath } from "@/i18n/config";
import { SITE_URL } from "@/lib/site";

const STATIC_PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "", priority: 1, changeFrequency: "daily" },
  { path: "/cases", priority: 0.9, changeFrequency: "daily" },
  { path: "/reels", priority: 0.7, changeFrequency: "daily" },
  { path: "/briefing", priority: 0.8, changeFrequency: "hourly" },
  { path: "/missing", priority: 0.8, changeFrequency: "daily" },
  { path: "/help", priority: 0.6, changeFrequency: "monthly" },
  { path: "/changes", priority: 0.7, changeFrequency: "weekly" },
  { path: "/changes/cards", priority: 0.5, changeFrequency: "weekly" },
  { path: "/contact", priority: 0.3, changeFrequency: "yearly" },
  { path: "/principles", priority: 0.4, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
];

/** 공개 사건 주소 전체. API가 꺼져 있으면 고정 페이지만 내보냄 */
async function caseEntries(): Promise<{ slug: string; updatedAt?: string }[]> {
  "use cache";
  cacheLife("hours");
  const out: { slug: string; updatedAt?: string }[] = [];
  let cursor: string | null = null;
  try {
    for (let page = 0; page < 50; page++) {
      const qs = new URLSearchParams({ take: "100", ...(cursor ? { cursor } : {}) });
      const res = await fetch(`${API_URL}/cases?${qs}`);
      if (!res.ok) break;
      const data = (await res.json()) as CaseListResponse;
      for (const c of data.items) out.push({ slug: c.slug, updatedAt: (c as { updatedAt?: string }).updatedAt });
      if (!data.nextCursor) break;
      cursor = data.nextCursor;
    }
  } catch {
    // API가 꺼져 있으면 고정 페이지만
  }
  return out;
}

function alternates(path: string) {
  const ko = `${SITE_URL}${path}`;
  const en = `${SITE_URL}${localizePath(path || "/", "en")}`;
  return { languages: { ko, en, "x-default": ko } };
}

/** 한국어·영어 주소를 각각 항목으로 내보내고, 둘 다 서로를 대체 언어로 알려 줌 */
function both(path: string, extra: Omit<MetadataRoute.Sitemap[number], "url" | "alternates">): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}${path}`, alternates: alternates(path), ...extra },
    { url: `${SITE_URL}${localizePath(path || "/", "en")}`, alternates: alternates(path), ...extra },
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cases = await caseEntries();
  return [
    ...STATIC_PAGES.flatMap((p) => both(p.path, { changeFrequency: p.changeFrequency, priority: p.priority })),
    ...cases.flatMap((c) =>
      both(`/cases/${encodeURIComponent(c.slug)}`, {
        ...(c.updatedAt && { lastModified: c.updatedAt }),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      }),
    ),
  ];
}
