import { z } from 'zod';

const count = z.coerce.number().int().min(0).max(100_000_000);

const pct = z.coerce.number().min(0).max(100);
const optional = <T extends z.ZodType>(schema: T) =>
  z.union([schema, z.null(), z.literal('')]).optional().transform((v) => (v === '' || v === undefined ? null : v));

// 업로드 이미지는 브라우저에서 WebP로 축소한다. 문자열 길이와 포맷을 서버에서도 확인한다.
const thumbnail = z.string().max(350_000).refine((value) => {
  if (!/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) return false;
  const bytes = Buffer.from(value.slice("data:image/webp;base64,".length), "base64");
  return bytes.length <= 256_000 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
}, "이미지를 저장할 수 없습니다. 다른 이미지를 선택해 주세요.");

export const instagramPostSchema = z.object({
  thumbnailData: z.union([thumbnail, z.null()]).optional(),
  postedOn: z.iso.date(),
  kind: z.enum(['STORY', 'FEED', 'REEL']),
  title: z.string().trim().min(1).max(200),
  caseSlug: z
    .union([z.string().trim().max(200), z.null()])
    .optional()
    .transform((v) => v || null),
  reach: count.default(0),
  likes: count.default(0),
  saves: count.default(0),
  shares: count.default(0),
  profileVisits: count.default(0),
  followsGained: count.default(0),
  note: z
    .union([z.string().trim().max(500), z.null()])
    .optional()
    .transform((v) => v || null),
  views: optional(count),
  viewers: optional(count),
  avgWatchSec: optional(z.coerce.number().min(0).max(3600)),
  durationSec: optional(z.coerce.number().int().min(0).max(3600)),
  skipRate: optional(pct),
  srcReels: optional(pct),
  srcExplore: optional(pct),
  srcProfile: optional(pct),
  srcStory: optional(pct),
  srcSearch: optional(pct),
  srcFeed: optional(pct),
  srcFollow: pct.nullable().optional(),
  audience: z.object({ countries: z.array(z.object({ label: z.string().trim().min(1).max(80), percentage: z.number().min(0).max(100) })).max(30), ageGroups: z.array(z.object({ label: z.string().trim().min(1).max(80), percentage: z.number().min(0).max(100) })).max(30), genders: z.array(z.object({ label: z.string().trim().min(1).max(80), percentage: z.number().min(0).max(100) })).max(30), followStatus: z.array(z.object({ label: z.string().trim().min(1).max(80), percentage: z.number().min(0).max(100) })).max(30).default([]) }).nullable().optional(),
  retention: z.array(z.object({ t: z.number().min(0).max(3600), p: pct })).max(60).nullable().optional(),
});
export type InstagramPostInput = z.infer<typeof instagramPostSchema>;

export const featureSchema = z.object({ featured: z.boolean() });
export const linkSchema = z.object({ url: z.url().max(500) });
