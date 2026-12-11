import { Module } from '@nestjs/common';
import { BriefingAdminController } from './briefing-admin.controller.js';
import { BriefingAdminService } from './briefing-admin.service.js';
import { BriefingController } from './briefing.controller.js';
import { BriefingRepository } from './briefing.repository.js';
import { BriefingService } from './briefing.service.js';
import { OpinionSummarizer } from './opinion-summarizer.js';
import { AdminCardStoriesController, CardStoriesController } from './card-stories.controller.js';
import { CardStoriesRepository } from './card-stories.repository.js';
import { TranslationsModule } from '../translations/translations.module.js';

/** 바람 브리핑(공개)과 브리핑 글 관리 */
@Module({
  imports: [TranslationsModule],
  controllers: [BriefingController, BriefingAdminController, CardStoriesController, AdminCardStoriesController],
  providers: [BriefingRepository, BriefingService, BriefingAdminService, OpinionSummarizer, CardStoriesRepository],
})
export class BriefingModule {}
