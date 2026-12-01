import { Prisma } from '../../generated/prisma/client.js';
import type { InstagramPostInput } from './admin-instagram.dto.js';

export function toInstagramPostData(body: InstagramPostInput) {
  const { retention, ...fields } = body;
  return {
    ...fields,
    postedOn: new Date(`${body.postedOn}T00:00:00Z`),
    ...(retention !== undefined ? { retention: retention ?? Prisma.JsonNull } : {}),
  };
}
