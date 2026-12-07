import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Put, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AdminGuard } from '../admin/auth/admin.guard.js';
import { OptionalVoterId, VoterId } from '../common/decorators/voter-id.decorator.js';
import { ZodPipe } from '../common/pipes/zod-validation.pipe.js';
import { weeklyPickSchema, weeklyVoteSchema, type WeeklyPickInput, type WeeklyVoteInput } from './dto/weekly.dto.js';
import { WeeklyService } from './weekly.service.js';

/** 브라우저가 아니라 Next 서버가 호출함. 투표자 ID는 httpOnly 쿠키에서 꺼내 헤더로 넘김 */
@Controller('weekly')
export class WeeklyController {
  constructor(private readonly weekly: WeeklyService) {}

  @Get('current')
  current(@OptionalVoterId() voterId?: string, @Query('locale') locale?: string) {
    return this.weekly.current(voterId, locale);
  }

  @Put(':id/vote')
  vote(
    @Param('id', ParseUUIDPipe) id: string,
    @VoterId() voterId: string,
    @Body(new ZodPipe(weeklyVoteSchema)) input: WeeklyVoteInput,
    @Query('locale') locale?: string,
  ) {
    return this.weekly.vote(id, voterId, input.choice, locale);
  }

  @Delete(':id/vote')
  unvote(@Param('id', ParseUUIDPipe) id: string, @VoterId() voterId: string, @Query('locale') locale?: string) {
    return this.weekly.unvote(id, voterId, locale);
  }
}

const weekParam = z.iso.date();

@Controller('admin/weekly')
@UseGuards(AdminGuard)
export class AdminWeeklyController {
  constructor(private readonly weekly: WeeklyService) {}

  @Get()
  list() {
    return this.weekly.adminList();
  }

  @Put()
  save(@Body(new ZodPipe(weeklyPickSchema)) input: WeeklyPickInput) {
    return this.weekly.save(input);
  }

  @Delete(':weekStart')
  remove(@Param('weekStart', new ZodPipe(weekParam)) weekStart: string) {
    return this.weekly.remove(weekStart);
  }
}
