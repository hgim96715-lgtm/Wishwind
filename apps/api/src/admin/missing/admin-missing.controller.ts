import { Body, Controller, Get, Param, Put, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AdminGuard } from '../auth/admin.guard.js';
import { ZodPipe } from '../../common/pipes/zod-validation.pipe.js';
import { adminMissingQuerySchema, adminMissingUpdateSchema, type AdminMissingQuery, type AdminMissingUpdate } from './admin-missing.dto.js';
import { AdminMissingService } from './admin-missing.service.js';

@Controller('admin/missing')
@UseGuards(AdminGuard)
export class AdminMissingController {
  constructor(private readonly service: AdminMissingService) {}

  @Get()
  list(@Query(new ZodPipe(adminMissingQuerySchema)) query: AdminMissingQuery) {
    return this.service.list(query);
  }

  @Put(':id/briefing')
  update(@Param('id', new ZodPipe(z.uuid())) id: string, @Body(new ZodPipe(adminMissingUpdateSchema)) body: AdminMissingUpdate) {
    return this.service.update(id, body.excluded);
  }
}
