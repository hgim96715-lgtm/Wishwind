import { Prisma } from '../../generated/prisma/client.js';
import type { InstagramPostInput } from './admin-instagram.dto.js';

export function toInstagramPostData(body: InstagramPostInput) {
  const { retention, audience, ...fields } = body;
  return {
    ...fields,
    postedOn: new Date(`${body.postedOn}T00:00:00Z`),
    ...(audience !== undefined ? { audience: audience ?? Prisma.DbNull } : {}),
    ...(retention !== undefined ? { retention: retention ?? Prisma.JsonNull } : {}),
  };
}
