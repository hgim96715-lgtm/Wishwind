import { Controller, Get, Headers, Param, ParseUUIDPipe, Query, Res } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { Response } from 'express';
import { ZodPipe } from '../common/pipes/zod-validation.pipe.js';
import { CasesService } from './cases.service.js';
import { listCasesSchema, type ListCasesQuery } from './dto/cases.dto.js';
import { translationLocale } from '../translations/case-translation.content.js';

@Controller('cases')
export class CasesController {
  constructor(private readonly cases: CasesService) {}

  @Get()
  list(@Query(new ZodPipe(listCasesSchema)) query: ListCasesQuery, @Query('locale') locale?: string) {
    return this.cases.list(query, translationLocale(locale));
  }

  /** 사건을 계기로 생긴 법·기념일·제도. ':slug'보다 먼저 둬야 'changes'가 사건 주소로 잡히지 않음 */
  @Get('changes')
  changes(@Query('locale') locale?: string) {
    return this.cases.changes(translationLocale(locale));
  }

  @Get('picks')
  picks(@Query('locale') locale?: string) {
    return this.cases.filePicks(translationLocale(locale));
  }

  @Get('reels')
  reels(@Query('locale') locale?: string) {
    return this.cases.reelCases(false, translationLocale(locale));
  }

  @Get('reels/all')
  allReelCases(@Query('locale') locale?: string) {
    return this.cases.reelCases(true, translationLocale(locale));
  }

  @Get('reels/:id/image')
  async reelImage(@Param('id', ParseUUIDPipe) id: string, @Headers('if-none-match') ifNoneMatch: string | undefined, @Res() res: Response) {
    const image = await this.cases.reelThumbnail(id);
    const etag = `"${createHash('sha256').update(image).digest('base64url')}"`;
    res.set({ 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=30, must-revalidate', ETag: etag, 'X-Content-Type-Options': 'nosniff' });
    if (ifNoneMatch?.split(',').some((tag) => tag.trim().replace(/^W\//, '') === etag)) {
      res.status(304).end();
      return;
    }
    res.send(image);
  }

  @Get('media')
  media(@Query('locale') locale?: string) {
    return this.cases.mediaCases(translationLocale(locale));
  }

  @Get('featured')
  featured(@Query('locale') locale?: string) {
    return this.cases.homeFeatured(translationLocale(locale));
  }

  @Get(':slug')
  detail(@Param('slug') slug: string, @Query('locale') locale?: string) {
    return this.cases.findBySlug(slug, translationLocale(locale));
  }
}
