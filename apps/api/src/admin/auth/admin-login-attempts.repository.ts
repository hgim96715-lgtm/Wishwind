import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

export type LoginResult = 'success' | 'wrong' | 'blocked';

@Injectable()
export class AdminLoginAttemptsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** 기록 실패가 로그인을 막지 않도록 오류는 삼킴. 90일 넘은 기록은 가끔 정리 */
  async record(data: { result: LoginResult; source: string; country: string | null; device: string | null; os: string | null }) {
    try {
      if (Math.random() < 0.02) await this.prisma.$executeRaw`DELETE FROM admin_login_attempts WHERE created_at < now() - interval '90 days'`;
      await this.prisma.$executeRaw`
        INSERT INTO admin_login_attempts (id, result, source, country, device, os)
        VALUES (gen_random_uuid(), ${data.result}, ${data.source}, ${data.country}, ${data.device}, ${data.os})`;
    } catch {
      // 기록 테이블 문제로 로그인이 실패하면 안 됨
    }
  }

  /** 최근 30일 시도 (최근 순 100건) */
  async recent() {
    // 마이그레이션 전(테이블 없음)이면 빈 목록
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
