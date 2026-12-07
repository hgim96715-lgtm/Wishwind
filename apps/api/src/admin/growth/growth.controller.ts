import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ZodPipe } from '../../common/pipes/zod-validation.pipe.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { growthWorkspaceSchema, type GrowthWorkspaceInput } from './dto/growth.dto.js';
import { GrowthService } from './growth.service.js';

@Controller('admin/growth-workspace')
@UseGuards(AdminGuard)
export class GrowthController {
  constructor(private readonly growth: GrowthService) {}

  @Get()
  get() {
    return this.growth.get();
  }

  @Put()
  save(@Body(new ZodPipe(growthWorkspaceSchema)) input: GrowthWorkspaceInput) {
    return this.growth.save(input);
  }
}
