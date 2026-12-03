import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class AdminLoginLimitRepository {
  constructor(private readonly prisma: PrismaService) {}

  async reserve(key: string): Promise<boolean> {
    if (Math.random() < 0.01) {
      await this.prisma.$executeRaw`DELETE FROM admin_login_limits WHERE expires_at <= now()`;
    }
    const rows = await this.prisma.$queryRaw<{ attempts: number }[]>`
      INSERT INTO admin_login_limits (key, attempts, expires_at)
      VALUES (${key}, 1, now() + interval '15 minutes')
      ON CONFLICT (key) DO UPDATE SET
        attempts = CASE WHEN admin_login_limits.expires_at <= now() THEN 1 ELSE admin_login_limits.attempts + 1 END,
        expires_at = CASE WHEN admin_login_limits.expires_at <= now() THEN now() + interval '15 minutes' ELSE admin_login_limits.expires_at END
      RETURNING attempts`;
    return rows[0].attempts <= 5;
  }

  async reset(key: string): Promise<void> {
    await this.prisma.$executeRaw`DELETE FROM admin_login_limits WHERE key = ${key}`;
  }
}
