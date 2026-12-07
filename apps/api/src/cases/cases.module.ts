import { Module } from '@nestjs/common';
import { CasesController } from './cases.controller.js';
import { CasesRepository } from './cases.repository.js';
import { CasesService } from './cases.service.js';
import { ReelStorageModule } from '../storage/reel-storage.module.js';
import { TranslationsModule } from '../translations/translations.module.js';
import { CaseAudioService } from './audio/case-audio.service.js';
import { GoogleTts } from './audio/google-tts.js';
import { AdminCaseAudioController } from './audio/admin-case-audio.controller.js';

@Module({
  imports: [ReelStorageModule, TranslationsModule],
  controllers: [CasesController, AdminCaseAudioController],
  providers: [CasesService, CasesRepository, GoogleTts, CaseAudioService],
})
export class CasesModule {}
