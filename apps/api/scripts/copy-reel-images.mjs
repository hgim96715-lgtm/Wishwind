import 'dotenv/config';
import { createHash, randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { S3Disk } from '@nestjs/storage';
import { PrismaClient } from '../dist/generated/prisma/client.js';

// Copy and verify only. Original DB data stays in place until a separate cleanup.
const names = ['DATABASE_URL', 'R2_ACCOUNT_ID', 'R2_REEL_BUCKET', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'];
for (const name of names) if (!process.env[name]) throw new Error(`${name} is required`);
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const disk = new S3Disk({
  bucket: process.env.R2_REEL_BUCKET,
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  region: 'auto',
  credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
});
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
try {
  const posts = await db.instagramPost.findMany({ where: { thumbnailData: { not: null }, thumbnailKey: null }, select: { id: true, thumbnailData: true } });
  for (const post of posts) {
    const prefix = 'data:image/webp;base64,';
    if (!post.thumbnailData?.startsWith(prefix)) throw new Error(`Invalid thumbnail: ${post.id}`);
    const bytes = Buffer.from(post.thumbnailData.slice(prefix.length), 'base64');
    const key = `reels/${randomUUID()}.webp`;
    await disk.put(key, bytes, { contentType: 'image/webp' });
    if (hash(bytes) !== hash(await disk.getBuffer(key))) throw new Error(`Verification failed: ${post.id}`);
    const result = await db.instagramPost.updateMany({ where: { id: post.id, thumbnailData: post.thumbnailData, thumbnailKey: null }, data: { thumbnailKey: key } });
    if (result.count !== 1) await disk.delete(key);
    else console.log(`Copied and verified ${post.id}`);
  }
  console.log(`Examined ${posts.length} images; original database data retained.`);
} finally {
  await db.$disconnect();
}
