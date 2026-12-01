import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ZodPipe } from '../../common/pipes/zod-validation.pipe.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { InstagramSyncService } from './instagram-sync.service.js';
import { AdminInstagramService } from './admin-instagram.service.js';
import {
  featureSchema,
  instagramPostSchema,
  linkSchema,
  type InstagramPostInput,
} from './admin-instagram.dto.js';

/** 인스타 게시물 기록·성과 숫자, 홈 대표 사건 지정 */
@Controller('admin/instagram')
@UseGuards(AdminGuard)
export class AdminInstagramController {
  constructor(private readonly service: AdminInstagramService, private readonly syncService: InstagramSyncService) {}

  @Get('sync')
  syncStatus() { return this.syncService.status(); }

  @Post('sync')
  syncNow() { return this.syncService.sync(); }

  @Post('posts/:id/link')
  bind(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(linkSchema)) body: { url: string }) {
    return this.syncService.bind(id, body.url);
  }

  @Get('posts')
  list() { return this.service.list(); }

  @Post('posts')
  create(@Body(new ZodPipe(instagramPostSchema)) body: InstagramPostInput) { return this.service.create(body); }

  @Patch('posts/:id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(instagramPostSchema)) body: InstagramPostInput) { return this.service.update(id, body); }

  @Delete('posts/:id')
  @HttpCode(200)
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.service.remove(id); }

  @Patch('feature/:slug')
  feature(@Param('slug') slug: string, @Body(new ZodPipe(featureSchema)) body: { featured: boolean }) { return this.service.feature(slug, body.featured); }
}
