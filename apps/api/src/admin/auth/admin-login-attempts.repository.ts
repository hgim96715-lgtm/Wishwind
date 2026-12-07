import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

export type LoginResult = 'success' | 'wrong' | 'blocked';

@Injectable()
export class AdminLoginAttemptsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async record(data: { result: LoginResult; source: string; country: string | null; device: string | null; os: string | null }) {
    try {
      if (Math.random() < 0.02) await this.prisma.$executeRaw`DELETE FROM admin_login_attempts WHERE created_at < now() - interval '90 days'`;
      await this.prisma.$executeRaw`
        INSERT INTO admin_login_attempts (id, result, source, country, device, os)
        VALUES (gen_random_uuid(), ${data.result}, ${data.source}, ${data.country}, ${data.device}, ${data.os})`;
    } catch {
    }
  }

  async recent() {
    try {
      return await this.prisma.$queryRaw<{ createdAt: Date; result: LoginResult; source: string; country: string | null; device: string | null; os: string | null }[]>`
      SELECT created_at AS "createdAt", result, source, country, device, os
      FROM admin_login_attempts
      WHERE created_at >= now() - interval '30 days'
      ORDER BY created_at DESC
      LIMIT 100`;
    } catch {
      return [];
    }
  }
}
