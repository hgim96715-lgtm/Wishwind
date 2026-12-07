import { z } from 'zod';

export const pageViewSchema = z.object({
  path: z.string().trim().startsWith('/').max(300),
  event: z.enum(['pageview', 'language_switch']).optional(),
  language: z.enum(['ko', 'en']).optional(),
  referrer: z.string().trim().max(500).optional(),
  /** 링크에 붙인 ?utm_source=값 (인스타 프로필 링크처럼 출처가 안 남는 곳을 구분) */
  source: z.string().trim().regex(/^[a-z0-9_-]{1,30}$/i).optional(),
  /** 브라우저 언어 (navigator.language, 예: en-US) */
  /** 페이지를 연 방식 (Sec-Fetch-Site, navigation type) */
  fetchSite: z.enum(['none', 'cross-site', 'same-site', 'same-origin']).optional(),
  navType: z.enum(['navigate', 'reload', 'back_forward', 'prerender']).optional(),
  lang: z.string().trim().regex(/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i).max(35).optional(),
});
export type PageViewInput = z.infer<typeof pageViewSchema>;

export const statsQuerySchema = z.object({
  days: z.coerce.number().int().refine((d) => [1, 7, 30, 90].includes(d)).default(30),
});
export type StatsQuery = z.infer<typeof statsQuerySchema>;
