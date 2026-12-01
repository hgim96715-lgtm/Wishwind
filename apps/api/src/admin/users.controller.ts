import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { ZodPipe } from '../common/pipes/zod-validation.pipe.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AdminGuard } from './auth/admin.guard.js';

const querySchema = z.object({ page: z.coerce.number().int().min(1).max(10000).default(1) });

@Controller('admin/users')
@UseGuards(AdminGuard)
export class AdminUsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query(new ZodPipe(querySchema)) { page }: z.infer<typeof querySchema>) {
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({ orderBy: [{ lastLoginAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * 30, take: 30,
        select: { id: true, nickname: true, createdAt: true, lastLoginAt: true, accounts: { select: { provider: true } } } }),
      this.prisma.user.count(),
    ]);
    return { items, total, page };
  }
}
