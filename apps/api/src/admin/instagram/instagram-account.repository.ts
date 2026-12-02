import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

type Activity = { follows: number | null; unfollows: number | null; since: string; until: string };
type Snapshot = { activity: Activity | null; followers: number; previous_followers: number | null; previous_at: Date | null; synced_at: Date };
@Injectable()
export class InstagramAccountRepository {
  constructor(private readonly prisma: PrismaService) {}
  async get() {
    const rows = await this.prisma.$queryRaw<Snapshot[]>`SELECT activity, followers, previous_followers, previous_at, synced_at FROM instagram_account_snapshot WHERE id = 1`;
    const row = rows[0];
    return row ? { followers: row.followers, activity: row.activity, previousFollowers: row.previous_followers, previousAt: row.previous_at, syncedAt: row.synced_at } : null;
  }
  async history() {
    const rows = await this.prisma.$queryRaw<{ day: Date; followers: number; synced_at: Date }[]>`SELECT day, followers, synced_at FROM instagram_follower_history WHERE day >= (now() AT TIME ZONE 'Asia/Seoul')::date - 29 ORDER BY day`;
    return rows.map((row) => ({ day: row.day.toISOString().slice(0, 10), followers: row.followers, syncedAt: row.synced_at }));
  }
  async save(followers: number, activity: Activity | null) {
    const activityJson = activity ? JSON.stringify(activity) : null;
    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`INSERT INTO instagram_account_snapshot (id, followers, activity, synced_at) VALUES (1, ${followers}, ${activityJson}::jsonb, now()) ON CONFLICT (id) DO UPDATE SET activity = EXCLUDED.activity, previous_followers = instagram_account_snapshot.followers, previous_at = instagram_account_snapshot.synced_at, followers = EXCLUDED.followers, synced_at = EXCLUDED.synced_at`;
      await tx.$executeRaw`INSERT INTO instagram_follower_history (day, followers, synced_at) VALUES ((now() AT TIME ZONE 'Asia/Seoul')::date, ${followers}, now()) ON CONFLICT (day) DO UPDATE SET followers = EXCLUDED.followers, synced_at = EXCLUDED.synced_at`;
    });
  }
}
