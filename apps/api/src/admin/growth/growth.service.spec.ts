import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { growthWorkspaceSchema } from './dto/growth.dto.js';
import { GrowthRepository } from './growth.repository.js';
import { GrowthService } from './growth.service.js';

const data = {
  instagramGoal: '', youtubeGoal: '', siteGoal: '', experiment: '', observation: '',
  mondayPlan: '바라몽 이야기', wednesdayPlan: '유튜브 롱폼 1편', dailyPlan: '쇼츠 1편',
};

describe('GrowthService', () => {
  it('저장된 기록이 없으면 초기 상태를 반환함', async () => {
    const repository = { find: vi.fn().mockResolvedValue(null) };
    const service = new GrowthService(repository as unknown as GrowthRepository);
    await expect(service.get()).resolves.toEqual({ data: null, revision: 0, updatedAt: null });
  });

  it('저장 결과를 응답 형식으로 반환함', async () => {
    const updatedAt = new Date('2026-12-07T00:00:00Z');
    const repository = { save: vi.fn().mockResolvedValue({ data, revision: 2, updated_at: updatedAt }) };
    const service = new GrowthService(repository as unknown as GrowthRepository);
    await expect(service.save({ data, revision: 1 })).resolves.toEqual({ data, revision: 2, updatedAt });
    expect(repository.save).toHaveBeenCalledWith({ data, revision: 1 });
  });

  it('다른 화면에서 변경된 버전은 충돌로 처리함', async () => {
    const repository = { save: vi.fn().mockResolvedValue(null) };
    const service = new GrowthService(repository as unknown as GrowthRepository);
    await expect(service.save({ data, revision: 1 })).rejects.toBeInstanceOf(ConflictException);
  });

  it('발행 계획을 검증하고 기존 기록도 허용함', () => {
    expect(growthWorkspaceSchema.parse({ data, revision: 1 }).data.mondayPlan).toBe('바라몽 이야기');
    expect(growthWorkspaceSchema.safeParse({ data: { ...data, mondayPlan: '가'.repeat(501) }, revision: 1 }).success).toBe(false);
    expect(growthWorkspaceSchema.safeParse({ data: { instagramGoal: '', youtubeGoal: '', siteGoal: '', experiment: '', observation: '' }, revision: 0 }).success).toBe(true);
  });

  it('자유 일정의 추가와 전체 삭제를 허용하고 빈 항목은 거부함', () => {
    const plans = [{ schedule: '목요일', content: '바라몽 이야기' }];
    expect(growthWorkspaceSchema.parse({ data: { ...data, publishingPlans: plans }, revision: 1 }).data.publishingPlans).toEqual(plans);
    expect(growthWorkspaceSchema.parse({ data: { ...data, publishingPlans: [] }, revision: 1 }).data.publishingPlans).toEqual([]);
    expect(growthWorkspaceSchema.safeParse({ data: { ...data, publishingPlans: [{ schedule: ' ', content: '내용' }] }, revision: 1 }).success).toBe(false);
  });

  it('달력 일정의 날짜와 제목을 검증함', () => {
    const event = { id: '8a715d16-83b6-4fb5-9083-52a044505461', date: '2026-12-07', title: '바라몽 이야기' };
    expect(growthWorkspaceSchema.parse({ data: { ...data, calendarEvents: [event] }, revision: 1 }).data.calendarEvents).toEqual([event]);
    expect(growthWorkspaceSchema.safeParse({ data: { ...data, calendarEvents: [{ ...event, date: '2026-02-30' }] }, revision: 1 }).success).toBe(false);
    expect(growthWorkspaceSchema.safeParse({ data: { ...data, calendarEvents: [{ ...event, title: ' ' }] }, revision: 1 }).success).toBe(false);
  });
});
