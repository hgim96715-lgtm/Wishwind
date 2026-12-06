import { Controller, Get, HttpCode, Logger, NotFoundException, Param, ParseUUIDPipe, Post, Query, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../admin/auth/admin.guard.js';
import { CaseTranslationSyncService } from './case-translation-sync.service.js';

/** 관리실: 사건 영어 번역 상태 보기·바로 옮기기 */
@Controller('admin/translations')
@UseGuards(AdminGuard)
export class AdminTranslationsController {
  private readonly logger = new Logger(AdminTranslationsController.name);
  constructor(private readonly sync: CaseTranslationSyncService) {}

  /** 번역은 수십 초~몇 분 걸려 관리실 요청 시간을 넘길 수 있음 → 뒤에서 돌리고 바로 답함 */
  private background(task: Promise<unknown>) {
    task.catch((e: unknown) => this.logger.warn(`사건 번역 실패: ${String(e)}`));
  }

  /** 옮길 칸이 남은 사건 (영상 사건 먼저) */
  @Get()
  async pending() {
    const queue = await this.sync.pendingQueue();
    return {
      configured: this.sync.isConfigured(),
      pending: queue.map(({ row, stale }) => ({ id: row.id, slug: row.slug, title: row.title, stale })),
    };
  }

  /** 다음 15분 작업을 기다리지 않고 지금 몇 건 옮김 */
  @Post('run')
  @HttpCode(202)
  run(@Query('limit') limit?: string) {
    if (!this.sync.isConfigured()) throw new ServiceUnavailableException('ANTHROPIC_API_KEY가 없어 번역할 수 없습니다.');
    const n = Math.min(Math.max(Number(limit) || 8, 1), 30);
    this.background(this.sync.runPending(n));
    return { started: true, limit: n };
  }

  @Get('cases/:id')
  async status(@Param('id', ParseUUIDPipe) id: string) {
    const status = await this.sync.status(id);
    if (!status) throw new NotFoundException('사건을 찾을 수 없습니다.');
    return status;
  }

  /** 사건 하나를 지금 옮김. force=1이면 이미 옮긴 칸도 다시 옮김 */
  @Post('cases/:id')
  @HttpCode(202)
  async translate(@Param('id', ParseUUIDPipe) id: string, @Query('force') force?: string) {
    if (!this.sync.isConfigured()) throw new ServiceUnavailableException('ANTHROPIC_API_KEY가 없어 번역할 수 없습니다.');
    if (!(await this.sync.status(id))) throw new NotFoundException('사건을 찾을 수 없습니다.');
    this.background(this.sync.translateCase(id, force === '1'));
    return { started: true };
  }
}
