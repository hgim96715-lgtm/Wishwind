import { describe, expect, it, vi } from 'vitest';
import { weeklyPickSchema } from './dto/weekly.dto.js';
import type { WeeklyRepository, PickRow } from './weekly.repository.js';
import { WeeklyService } from './weekly.service.js';

const pick: PickRow = {
  id: '0194f2c0-0000-7000-8000-000000000001',
  weekStart: new Date('2026-11-30T00:00:00Z'),
  question: '같은 일이 반복되지 않으려면?',
  choices: ['A', 'B', 'C'],
  note: null,
  questionEn: null,
  choicesEn: null,
  noteEn: null,
  caseId: '0194f2c0-0000-7000-8000-000000000002',
  slug: 'sample',
  title: '예시 사건',
  summary: '요약',
  status: 'SOLVED',
  category: 'HOMICIDE',
  country: 'KR',
  occurredAt: null,
};

function setup(myChoice: number | null) {
  const repo = {
    current: vi.fn().mockResolvedValue(pick),
    counts: vi.fn().mockResolvedValue([
      { pickId: pick.id, choice: 0, n: 3 },
      { pickId: pick.id, choice: 2, n: 1 },
    ]),
    myChoice: vi.fn().mockResolvedValue(myChoice),
  } as unknown as WeeklyRepository;
  return new WeeklyService(repo, { isConfigured: () => false } as never, {} as never);
}

describe('WeeklyService.current', () => {
  it('고르기 전에는 비율을 숨기고 참여 인원만 알려 줌', async () => {
    const { pick: view } = await setup(null).current('0194f2c0-0000-7000-8000-0000000000aa');
    expect(view).toMatchObject({ total: 4, votes: null, myChoice: null, weekStart: '2026-11-30', weekEnd: '2026-12-06' });
  });

  it('고른 뒤에는 보기 순서대로 표 수를 줌 (표가 없는 보기는 0)', async () => {
    const { pick: view } = await setup(1).current('0194f2c0-0000-7000-8000-0000000000aa');
    expect(view?.votes).toEqual([3, 0, 1]);
    expect(view?.myChoice).toBe(1);
  });
});

describe('weeklyPickSchema', () => {
  const base = { caseSlug: 'sample', question: '무엇이 필요할까요?', choices: ['가', '나'] };
  it('월요일만 주 시작일로 받음', () => {
    expect(weeklyPickSchema.safeParse({ ...base, weekStart: '2026-11-30' }).success).toBe(true);
    expect(weeklyPickSchema.safeParse({ ...base, weekStart: '2026-12-01' }).success).toBe(false);
  });
  it('보기는 2~4개', () => {
    expect(weeklyPickSchema.safeParse({ ...base, weekStart: '2026-11-30', choices: ['하나'] }).success).toBe(false);
    expect(weeklyPickSchema.safeParse({ ...base, weekStart: '2026-11-30', choices: ['1', '2', '3', '4', '5'] }).success).toBe(false);
  });
});
