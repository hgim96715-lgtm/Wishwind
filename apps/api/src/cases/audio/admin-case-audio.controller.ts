import { Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../../admin/auth/admin.guard.js';
import { CaseAudioService } from './case-audio.service.js';

@Controller('admin/case-audio')
@UseGuards(AdminGuard)
export class AdminCaseAudioController {
  constructor(private readonly audio: CaseAudioService) {}

  @Get()
  status() {
    return this.audio.status();
  }

  @Post('run')
  @HttpCode(202)
  run() {
    void this.audio.runPending(10).catch(() => undefined);
    return { started: true };
  }
}
