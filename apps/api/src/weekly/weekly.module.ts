import { Module } from '@nestjs/common';
import { TranslationsModule } from '../translations/translations.module.js';
import { AdminWeeklyController, WeeklyController } from './weekly.controller.js';
import { WeeklyRepository } from './weekly.repository.js';
import { WeeklyService } from './weekly.service.js';

/** 이번 주의 사건 파일: 홈 최상단 질문 하나 + 관리실에서 주마다 정하기 */
@Module({
  imports: [TranslationsModule],
  controllers: [WeeklyController, AdminWeeklyController],
  providers: [WeeklyRepository, WeeklyService],
})
export class WeeklyModule {}
