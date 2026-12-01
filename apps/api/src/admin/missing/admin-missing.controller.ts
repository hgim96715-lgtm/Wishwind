import { Body, Controller, Get, Param, Put, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AdminGuard } from '../auth/admin.guard.js';
import { ZodPipe } from '../../common/pipes/zod-validation.pipe.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const querySchema = z.object({ q: z.string().trim().max(100).default(''), page: z.coerce.number().int().min(1).max(10000).default(1), source: z.enum(['ALL', 'SAFE182', 'FBI']).default('ALL') });
const idSchema = z.uuid();
const updateSchema = z.object({ excluded: z.boolean() });

@Controller('admin/missing')
@UseGuards(AdminGuard)
export class AdminMissingController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query(new ZodPipe(querySchema)) query: z.infer<typeof querySchema>) {
    const where = { status: 'ACTIVE' as const, ...(query.source !== 'ALL' ? { source: query.source } : {}), ...(query.q ? { name: { contains: query.q, mode: 'insensitive' as const } } : {}) };
    const [items, total] = await Promise.all([
      this.prisma.missingPerson.findMany({ where, orderBy: [{ name: 'asc' }, { id: 'asc' }], skip: (query.page - 1) * 30, take: 30,
        select: { id: true, name: true, thumbUrl: true, source: true, region: true, missingDate: true, briefingExcluded: true } }),
      this.prisma.missingPerson.count({ where }),
    ]);
    return { items, total, page: query.page };
  }

  @Put(':id/briefing')
  async update(@Param('id', new ZodPipe(idSchema)) id: string, @Body(new ZodPipe(updateSchema)) body: z.infer<typeof updateSchema>) {
    await this.prisma.missingPerson.update({ where: { id }, data: { briefingExcluded: body.excluded } });
    return { ok: true };
  }
}
