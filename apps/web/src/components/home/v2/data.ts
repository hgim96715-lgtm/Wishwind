import { cacheLife, cacheTag } from "next/cache";
import { getCases, getReelCases } from "@/lib/cases/api";
import { getAllMissing } from "@/lib/missing/api";
import { getChanges } from "@/lib/cases/changes";
import { getBriefing } from "@/lib/briefing/api";
import { publishedStories } from "@/lib/card-stories";
import { caseRoomCountry, COUNTRY_ORDER } from "@/lib/cases/labels";
import type { Locale } from "@/i18n/config";
import type { CaseCategory, CaseClosure, CaseStatus, Country, ReelCaseItem } from "@/lib/cases/types";

/** 홈에 놓는 사건 한 장 (서류철 카드·티커·바라몽 추천에 씀). 화면에 필요한 칸만 */
export interface HomeCase {
  slug: string;
  title: string;
  country: Country;
  category: CaseCategory;
  status: CaseStatus;
  closure: CaseClosure | null;
  year: number | null;
  /** 날짜까지 알려진 사건만 MM-DD (바라몽의 '오늘의 기억'에 씀) */
  mmdd: string | null;
  location: string | null;
  summary: string;
}

export interface HomeData {
  /** 모두 실제 데이터에서 셈. 불러오지 못하면 null (숫자를 지어내지 않음) */
  stats: { cases: number | null; missing: number | null; unsolved: number | null; videos: number | null };
  /** 나라별 서랍: 나라마다 대표 서류철 5장 + 전체 */
  drawers: Record<Country | "ALL", HomeCase[]>;
  /** 서랍마다 실제 기록 건수 (바라몽 말풍선에 씀) */
  drawerCounts: Record<Country | "ALL", number>;
  /** 사건 기록실 카드 티커: 최근 기록된 사건 제목 */
  recent: string[];
  /** 날짜가 정해진 사건 (오늘의 기억 고르기용, 가벼운 칸만) */
  dated: Pick<HomeCase, "slug" | "title" | "category" | "year" | "mmdd" | "country">[];
  /** '사건 → 바뀐 것' 짧은 줄 */
  changes: { caseTitle: string; name: string; year: number | null }[];
  /** 바람 브리핑 한 줄 소식 */
  briefing: string[];
  reels: ReelCaseItem[];
  /** 바라몽의 카드뉴스: 앞 장 세 장까지 (홈에서 겹쳐 펼쳐 보여 줌) */
  stories: { id: string; title: string; summary: string; count: number; slides: string[] }[];
}

/** 홈에는 두 편만: 가장 최근 공개한 한 편 + 나머지 중 날마다 바뀌는 한 편 */
function homeStories<T extends { id: string; publishedAt: string }>(all: T[]): T[] {
  const sorted = [...all].sort((a, b) => (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0));
  if (sorted.length <= 2) return sorted;
  const day = Math.floor((Date.now() + 9 * 3_600_000) / 86_400_000);
  return [sorted[0], sorted[1 + (day % (sorted.length - 1))]];
}

const shortTitle = (t: string) => t.replace(/\s*\([^)]*\)\s*$/, "").trim();

function toHomeCase(c: Awaited<ReturnType<typeof getCases>>["items"][number]): HomeCase {
  const iso = c.occurredAt;
  return {
    slug: c.slug,
    title: c.title,
    country: caseRoomCountry(c.country),
    category: c.category,
    status: c.status,
    closure: c.closure,
    year: iso ? new Date(iso).getUTCFullYear() : null,
    mmdd: iso && c.occurredAtPrecision === "DAY" ? iso.slice(5, 10) : null,
    location: c.location,
    summary: c.summary.length > 90 ? `${c.summary.slice(0, 88)}…` : c.summary,
  };
}

/** 대표 서류철 (홈은 4~5장만): 미제를 앞에, 그 안에서는 원래 순서(최근 기록 순)대로 */
function pick(items: HomeCase[], n = 5) {
  return [...items.filter((c) => c.status === "UNSOLVED"), ...items.filter((c) => c.status !== "UNSOLVED")].slice(0, n);
}

export async function loadHomeData(locale: Locale): Promise<HomeData> {
  "use cache";
  cacheLife("minutes");
  cacheTag("cases");
  const [cases, missing, changes, briefing, reels, stories] = await Promise.allSettled([
    getCases({}, locale),
    getAllMissing(),
    getChanges(locale),
    getBriefing(),
    getReelCases(true, locale),
    publishedStories(locale),
  ]);
  const items = cases.status === "fulfilled" ? cases.value.items.map(toHomeCase) : [];
  const drawers = Object.fromEntries([
    ...COUNTRY_ORDER.map((c) => [c, pick(items.filter((i) => i.country === c))]),
    ["ALL", pick(items)],
  ]) as HomeData["drawers"];
  const reelList = reels.status === "fulfilled" ? reels.value : [];
  const b = briefing.status === "fulfilled" ? briefing.value : null;
  const briefingLines = [
    ...(b?.posts ?? []).map((p) => p.title),
    ...(b?.news ?? []).map((n) => (locale === "en" ? n.title : n.titleKo ?? n.title)),
  ].filter(Boolean).slice(0, 5);
  return {
    stats: {
      cases: cases.status === "fulfilled" ? items.length : null,
      missing: missing.status === "fulfilled" ? missing.value.length : null,
      unsolved: cases.status === "fulfilled" ? items.filter((c) => c.status === "UNSOLVED").length : null,
      videos: reels.status === "fulfilled" ? reelList.length : null,
    },
    drawers,
    drawerCounts: Object.fromEntries([
      ...COUNTRY_ORDER.map((c) => [c, items.filter((i) => i.country === c).length]),
      ["ALL", items.length],
    ]) as HomeData["drawerCounts"],
    recent: items.slice(0, 8).map((c) => shortTitle(c.title)),
    dated: items.filter((c) => c.mmdd).map(({ slug, title, category, year, mmdd, country }) => ({ slug, title, category, year, mmdd, country })),
    changes: (changes.status === "fulfilled" ? changes.value : [])
      .filter((c) => c.kind !== "DAY")
      .slice(0, 6)
      .map((c) => ({ caseTitle: shortTitle(c.case.title), name: c.name, year: c.year })),
    briefing: briefingLines,
    reels: reelList.slice(0, 6),
    stories: homeStories(stories.status === "fulfilled" ? stories.value : []).map((s) => ({ id: s.id, title: s.title, summary: s.summary, count: s.slides.length, slides: s.slides.slice(0, 3).map((x) => x.url) })),
  };
}
