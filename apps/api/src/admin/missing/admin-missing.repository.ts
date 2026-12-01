import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AdminMissingQuery } from './admin-missing.dto.js';

@Injectable()
export class AdminMissingRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: AdminMissingQuery) {
    const where = { status: 'ACTIVE' as const, ...(query.source !== 'ALL' ? { source: query.source } : {}), ...(query.q ? { name: { contains: query.q, mode: 'insensitive' as const } } : {}) };
    const [items, total] = await Promise.all([
      this.prisma.missingPerson.findMany({ where, orderBy: [{ name: 'asc' }, { id: 'asc' }], skip: (query.page - 1) * 30, take: 30,
        select: { id: true, name: true, thumbUrl: true, source: true, region: true, missingDate: true, briefingExcluded: true } }),
      this.prisma.missingPerson.count({ where }),
    ]);
    return { items, total };
  }

  setBriefingExcluded(id: string, excluded: boolean) {
    return this.prisma.missingPerson.update({ where: { id }, data: { briefingExcluded: excluded } });
  }
}
