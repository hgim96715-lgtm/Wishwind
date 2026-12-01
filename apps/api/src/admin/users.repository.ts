import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AdminUsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(page: number) {
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({ orderBy: [{ lastLoginAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * 30, take: 30,
        select: { id: true, nickname: true, createdAt: true, lastLoginAt: true, accounts: { select: { provider: true } } } }),
      this.prisma.user.count(),
    ]);
    return { items, total };
  }
}
