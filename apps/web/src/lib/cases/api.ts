import { cacheLife, cacheTag } from "next/cache";
import { toQueryString, type CaseFilters } from "./filters";
import type { CaseDetail, CaseListResponse, MediaCaseItem } from "./types";
import type { Locale } from "@/i18n/config";

/** 영어 화면이면 API에 저장된 번역을 덧씌워 달라고 함 (번역이 없는 칸은 한국어 원문) */
export function localeQuery(locale: Locale | undefined, sep: "?" | "&" = "?") {
  return locale === "en" ? `${sep}locale=en` : "";
}

/**
 * 서버 컴포넌트에서만 호출함 (브라우저 → Next 서버 → NestJS).
 * 브라우저가 API를 직접 부르지 않으므로 CORS 설정이 필요 없음.
 */
export const API_URL = process.env.API_URL ?? "http://localhost:4000/api";

export class ApiUnavailableError extends Error {}
/** 필터 값이 잘못돼 API가 400을 돌려준 경우 */
export class InvalidQueryError extends Error {}

async function request<T>(path: string): Promise<T | null> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`);
  } catch (cause) {
    // ECONNREFUSED 등: API 서버가 꺼져 있음
    throw new ApiUnavailableError(`API 서버에 연결할 수 없습니다: ${API_URL}`, {
      cause,
    });
  }
  if (res.status === 404) return null;
  if (res.status === 400) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new InvalidQueryError(body?.message ?? "검색 조건이 잘못됐습니다");
  }
  if (!res.ok) throw new Error(`API 오류 ${res.status}: ${path}`);
  return (await res.json()) as T;
}

export async function getCases(filters: CaseFilters = {}, locale?: Locale): Promise<CaseListResponse> {
  const qs = toQueryString(filters);
  const items: CaseListResponse["items"] = [];
  const seenCursors = new Set<string>();
  let cursor: string | null = null;
  do {
    const cursorQuery: string = cursor ? `&cursor=${encodeURIComponent(cursor)}` : "";
    const page: CaseListResponse | null = await request<CaseListResponse>(`/cases?take=100${qs ? `&${qs}` : ""}${cursorQuery}${localeQuery(locale, "&")}`);
    if (!page) break;
    items.push(...page.items);
    cursor = page.nextCursor;
    if (cursor && seenCursors.has(cursor)) throw new Error("사건 목록의 다음 페이지를 불러올 수 없습니다.");
    if (cursor) seenCursors.add(cursor);
  } while (cursor);
  return { items, nextCursor: null };
}

/** 관리실에서 '오늘의 사건 파일'로 고정한 사건 (없으면 빈 목록) */
export async function getFilePicks(locale?: Locale): Promise<CaseListResponse["items"]> {
  return (await request<{ items: CaseListResponse["items"] }>(`/cases/picks${localeQuery(locale)}`))?.items ?? [];
}

/** 다큐·방송·영화로 다뤄진 사건 (없으면 빈 목록) */
export async function getMediaCases(locale?: Locale): Promise<MediaCaseItem[]> {
  return (await request<{ items: MediaCaseItem[] }>(`/cases/media${localeQuery(locale)}`))?.items ?? [];
}

/** 최근 인스타 릴스에서 다룬 사건 (없으면 빈 목록) */
export async function getReelCases(all = false, locale?: Locale): Promise<CaseListResponse["items"]> {
  return (await request<{ items: CaseListResponse["items"] }>(`${all ? "/cases/reels/all" : "/cases/reels"}${localeQuery(locale)}`))?.items ?? [];
}

/** 사건 파일 끝 '이어서 펼쳐 볼 사건': 같은 유형 사건 몇 건 (실패하면 빈 목록) */
export async function getSimilarCases(category: string, exclude: string, take = 3, locale?: Locale): Promise<CaseListResponse["items"]> {
  try {
    const page = await request<CaseListResponse>(`/cases?take=12&category=${encodeURIComponent(category)}${localeQuery(locale, "&")}`);
    return (page?.items ?? []).filter((c) => c.slug !== exclude).slice(0, take);
  } catch {
    return [];
  }
}

/** 관리실에서 홈 대표로 지정한 사건 (없으면 빈 목록) */
export async function getHomeFeatured(locale?: Locale): Promise<CaseListResponse["items"]> {
  return (await request<{ items: CaseListResponse["items"] }>(`/cases/featured${localeQuery(locale)}`))?.items ?? [];
}

export async function getCase(slug: string, locale?: Locale): Promise<CaseDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("cases", `case-${slug}`);
  return request<CaseDetail>(`/cases/${encodeURIComponent(slug)}${localeQuery(locale)}`);
}
