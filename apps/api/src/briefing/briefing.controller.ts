import { Controller, Get, Query } from '@nestjs/common';
import { BriefingService } from './briefing.service.js';
import { translationLocale } from '../translations/case-translation.content.js';

/** 바람 브리핑 (공개) */
@Controller('briefing')
export class BriefingController {
  constructor(private readonly briefing: BriefingService) {}

  @Get()
  overview(@Query('locale') locale?: string) {
    return this.briefing.overview(translationLocale(locale));
  }
}
