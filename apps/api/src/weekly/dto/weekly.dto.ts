import { z } from 'zod';

export const MAX_CHOICES = 4;

export const weeklyVoteSchema = z.object({ choice: z.number().int().min(0).max(MAX_CHOICES - 1) });
export type WeeklyVoteInput = z.infer<typeof weeklyVoteSchema>;

/** 관리실에서 한 주의 사건·질문을 정함. 같은 주를 다시 저장하면 덮어씀 */
export const weeklyPickSchema = z.object({
  weekStart: z.iso.date().refine((d) => new Date(`${d}T00:00:00Z`).getUTCDay() === 1, {
    message: '주의 시작일은 월요일이어야 합니다.',
  }),
  caseSlug: z.string().trim().regex(/^[a-z0-9-]{1,200}$/),
  question: z.string().trim().min(5).max(200),
  choices: z.array(z.string().trim().min(1).max(80)).min(2).max(MAX_CHOICES),
  note: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((v) => v || null),
});
export type WeeklyPickInput = z.infer<typeof weeklyPickSchema>;
