import { Controller, Get, Param, ParseUUIDPipe, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ZodPipe } from '../common/pipes/zod-validation.pipe.js';
import { CasesService } from './cases.service.js';
import { listCasesSchema, type ListCasesQuery } from './dto/cases.dto.js';

@Controller('cases')
export class CasesController {
  constructor(private readonly cases: CasesService) {}

  @Get()
  list(@Query(new ZodPipe(listCasesSchema)) query: ListCasesQuery) {
    return this.cases.list(query);
  }

  /** 사건을 계기로 생긴 법·기념일·제도. ':slug'보다 먼저 둬야 'changes'가 사건 주소로 잡히지 않음 */
  @Get('changes')
  changes() {
    return this.cases.changes();
  }

  @Get('picks')
  picks() {
    return this.cases.filePicks();
  }

  @Get('reels')
  reels() {
    return this.cases.reelCases();
  }

  @Get('reels/all')
  allReelCases() {
    return this.cases.reelCases(true);
  }

  @Get('reels/:id/image')
  async reelImage(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const image = await this.cases.reelThumbnail(id);
    res.set({ 'Content-Type': 'image/webp', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.send(image);
  }

  @Get('media')
  media() {
    return this.cases.mediaCases();
  }

  @Get('featured')
  featured() {
    return this.cases.homeFeatured();
  }

  @Get(':slug')
  detail(@Param('slug') slug: string) {
    return this.cases.findBySlug(slug);
  }
}
