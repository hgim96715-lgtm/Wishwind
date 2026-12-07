import { Controller, Get, UseGuards } from '@nestjs/common';
import { AdminGuard } from './admin.guard.js';
import { AdminLoginAttemptsRepository } from './admin-login-attempts.repository.js';

@Controller('admin/login-attempts')
@UseGuards(AdminGuard)
export class AdminLoginAttemptsController {
  constructor(private readonly attempts: AdminLoginAttemptsRepository) {}

  @Get()
  async list() {
    const items = await this.attempts.recent();
    const failed = items.filter((i) => i.result !== 'success');
    return {
      items,
      failed24h: failed.filter((i) => Date.now() - new Date(i.createdAt).getTime() < 86_400_000).length,
      failed30d: failed.length,
    };
  }
}
