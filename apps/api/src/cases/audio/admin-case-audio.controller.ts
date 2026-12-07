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

  /** 지금 몇 건 만들기 (오래 걸려서 기다리지 않고 바로 답함) */
  @Post('run')
  @HttpCode(202)
  run() {
    void this.audio.runPending(10).catch(() => undefined);
    return { started: true };
  }
}
