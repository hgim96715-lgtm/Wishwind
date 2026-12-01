import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { ZodPipe } from '../common/pipes/zod-validation.pipe.js';
import { AdminUsersService } from './users.service.js';
import { AdminGuard } from './auth/admin.guard.js';

const querySchema = z.object({ page: z.coerce.number().int().min(1).max(10000).default(1) });

@Controller('admin/users')
@UseGuards(AdminGuard)
export class AdminUsersController {
  constructor(private readonly service: AdminUsersService) {}

  @Get()
  list(@Query(new ZodPipe(querySchema)) { page }: z.infer<typeof querySchema>) {
    return this.service.list(page);
  }
}
