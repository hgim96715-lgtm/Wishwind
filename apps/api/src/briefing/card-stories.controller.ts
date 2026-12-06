import { Body, Controller, Get, NotFoundException, Param, ParseIntPipe, ParseUUIDPipe, Put, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { AdminGuard } from '../admin/auth/admin.guard.js';
import { ZodPipe } from '../common/pipes/zod-validation.pipe.js';
import { CardStoriesRepository, type CardStory } from './card-stories.repository.js';
import { CaseTranslationsRepository } from '../translations/case-translations.repository.js';
import { translationLocale } from '../translations/case-translation.content.js';
import { overlayStory } from '../translations/case-translation.overlay.js';

const slide = z.object({ image: z.string().max(240000).regex(/^data:image\/webp;base64,UklGR[0-9a-zA-Z+/=]+$/), alt: z.string().trim().min(1).max(300) });
const schema = z.object({ title: z.string().trim().min(1).max(200), summary: z.string().trim().min(1).max(1000), body: z.string().trim().min(1).max(15000), sourceTitle: z.string().trim().min(1).max(200), sourceUrl: z.url({ protocol: /^https?$/ }), relatedCaseSlug: z.string().trim().regex(/^[a-z0-9_-]{1,200}$/).nullable().optional(), checkedOn: z.iso.date(), slides: z.array(slide).min(1).max(6), isPublished: z.boolean() });
function publicStory(story: CardStory) {
  return { id: story.id, title: story.title, summary: story.summary, body: story.body, sourceTitle: story.sourceTitle, sourceUrl: story.sourceUrl, relatedCaseSlug: story.relatedCaseSlug, checkedOn: story.checkedOn, publishedAt: story.publishedAt, slides: story.slides.map((s, index) => ({ alt: s.alt, url: `/api/card-stories/${story.id}/images/${index}` })) };
}

@Controller('card-stories')
export class CardStoriesController {
  constructor(private readonly repo: CardStoriesRepository, private readonly translations: CaseTranslationsRepository) {}

  /** 영어 화면이면 저장된 번역을 덧씌움 (번역이 없는 칸은 한국어 원문) */
  private async localize(stories: ReturnType<typeof publicStory>[], locale: string | undefined) {
    const lang = translationLocale(locale);
    if (!lang || stories.length === 0) return stories;
    const contents = await this.translations.findStoryContents(stories.map((s) => s.id), lang);
    return stories.map((story) => overlayStory(story, contents.get(story.id)));
  }

  @Get() async list(@Query('locale') locale?: string) { return this.localize((await this.repo.list(true)).map(publicStory), locale); }
  @Get(':id') async get(@Param('id', ParseUUIDPipe) id: string, @Query('locale') locale?: string) { const story = await this.repo.find(id, true); if (!story) throw new NotFoundException(); return (await this.localize([publicStory(story)], locale))[0]; }
  @Get(':id/images/:index') async image(@Param('id', ParseUUIDPipe) id: string, @Param('index', ParseIntPipe) index: number, @Res() res: Response) {
    const story = await this.repo.find(id, true); const value = story?.slides[index]?.image;
    if (!value) throw new NotFoundException();
    res.set({ 'Content-Type': 'image/webp', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }).send(Buffer.from(value.slice('data:image/webp;base64,'.length), 'base64'));
  }
}

@Controller('admin/card-stories')
@UseGuards(AdminGuard)
export class AdminCardStoriesController {
  constructor(private readonly repo: CardStoriesRepository) {}
  @Get() list() { return this.repo.list(false); }
  @Get(':id') async get(@Param('id', ParseUUIDPipe) id: string) { const story = await this.repo.find(id, false); if (!story) throw new NotFoundException(); return story; }
  @Put(':id') async save(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(schema)) body: z.infer<typeof schema>) { if (body.relatedCaseSlug && !await this.repo.caseExists(body.relatedCaseSlug)) throw new NotFoundException("연결할 사건을 찾을 수 없습니다."); await this.repo.save(id, { ...body, relatedCaseSlug: body.relatedCaseSlug ?? null }); return { ok: true }; }
}
