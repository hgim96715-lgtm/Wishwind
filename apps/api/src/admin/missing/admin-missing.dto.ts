import { z } from 'zod';

export const adminMissingQuerySchema = z.object({
  q: z.string().trim().max(100).default(''),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  source: z.enum(['ALL', 'SAFE182', 'FBI']).default('ALL'),
});
export const adminMissingUpdateSchema = z.object({ excluded: z.boolean() });
export type AdminMissingQuery = z.infer<typeof adminMissingQuerySchema>;
export type AdminMissingUpdate = z.infer<typeof adminMissingUpdateSchema>;
