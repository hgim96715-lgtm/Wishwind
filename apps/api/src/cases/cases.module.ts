import { Module } from '@nestjs/common';
import { CasesController } from './cases.controller.js';
import { CasesRepository } from './cases.repository.js';
import { CasesService } from './cases.service.js';
import { ReelStorageModule } from '../storage/reel-storage.module.js';
import { TranslationsModule } from '../translations/translations.module.js';

@Module({
  imports: [ReelStorageModule, TranslationsModule],
  controllers: [CasesController],
  providers: [CasesService, CasesRepository],
})
export class CasesModule {}
