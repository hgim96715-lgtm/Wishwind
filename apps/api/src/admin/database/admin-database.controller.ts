import { Controller, Get, UseGuards } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { TABLE_CATALOG } from './database-catalog.js';

@Controller('admin/database')
@UseGuards(AdminGuard)
export class AdminDatabaseController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async get() {
    const [info] = await this.prisma.$queryRaw<{ name: string; size: bigint; version: string }[]>`
      SELECT current_database() AS name, pg_database_size(current_database()) AS size, split_part(version(), ' ', 2) AS version`;
    const tables = await this.prisma.$queryRaw<{ name: string; size: bigint }[]>`
      SELECT c.relname AS name, pg_total_relation_size(c.oid) AS size
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname <> '_prisma_migrations'
      ORDER BY c.relname`;
    const rows = await Promise.all(
      tables
        .filter((t) => /^[a-z0-9_]+$/.test(t.name))
        .map(async (t) => {
          const [r] = await this.prisma.$queryRawUnsafe<{ n: number }[]>(`SELECT count(*)::int AS n FROM "${t.name}"`);
          const meta = TABLE_CATALOG[t.name];
          return {
            name: t.name,
            group: meta?.group ?? '새로 생긴 테이블',
            label: meta?.label ?? t.name,
            description: meta?.description ?? '설명이 아직 없습니다. database-catalog.ts에 적어 주세요.',
            href: meta?.href ?? null,
            retired: meta?.retired ?? false,
            rows: r?.n ?? 0,
            bytes: Number(t.size),
          };
        }),
    );
    const migrations = await this.prisma.$queryRaw<{ name: string; finishedAt: Date | null; startedAt: Date }[]>`
      SELECT migration_name AS name, finished_at AS "finishedAt", started_at AS "startedAt"
      FROM _prisma_migrations ORDER BY started_at DESC LIMIT 40`;
    return {
      database: { name: info.name, bytes: Number(info.size), version: info.version },
      tables: rows,
      missingFromCatalog: rows.filter((r) => !TABLE_CATALOG[r.name]).map((r) => r.name),
      migrations,
    };
  }
}
