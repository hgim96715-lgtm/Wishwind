import { Module } from '@nestjs/common';
import { CaseTranslationSyncService } from './case-translation-sync.service.js';
import { CaseTranslationsRepository } from './case-translations.repository.js';
import { CaseTranslator } from './case-translator.js';
import { AdminTranslationsController } from './admin-translations.controller.js';

/** 사건 본문 번역 저장·조회. 공개 사건 API가 영어 화면에 덧씌우고, 관리실이 바로 옮기기를 부름 */
@Module({
  controllers: [AdminTranslationsController],
  providers: [CaseTranslationsRepository, CaseTranslator, CaseTranslationSyncService],
  exports: [CaseTranslationsRepository, CaseTranslationSyncService, CaseTranslator],
})
export class TranslationsModule {}
