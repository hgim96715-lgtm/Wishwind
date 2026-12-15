import { AnalyticsService } from './analytics.service.js';
import type { AnalyticsRepository } from './analytics.repository.js';
import type { ConfigService } from '@nestjs/config';

describe('유입 경로별로 열어본 페이지', () => {
  it('같은 출처 이름을 합치고 페이지별 방문 수와 조회 수를 표시함', async () => {
    const empty = vi.fn().mockResolvedValue([]);
    const repo = {
      daily: empty, topPaths: empty, topCases: empty, referrers: empty, rooms: empty, countries: empty, countryPages: empty, languageSwitches: empty, engagement: empty,
      since: vi.fn().mockResolvedValue({ views: 0, visitors: 0 }),
      participation: vi.fn().mockResolvedValue({}), topAnsweredQuestions: empty,
      firstVisits: empty, singlePageVisitors: vi.fn().mockResolvedValue(0), hourly: empty,
      sourceBounce: empty, sentenceVoteBreakdown: empty, rememberBreakdown: empty,
      sourcePages: vi.fn().mockResolvedValue([
        { host: 'facebook.com', path: '/ig', visitors: 3, views: 3 },
        { host: 'm.facebook.com', path: '/ig', visitors: 3, views: 4 },
        { host: 'utm:ig', path: '/', visitors: 2, views: 2 },
      ]),
      caseTitles: vi.fn().mockResolvedValue([]),
    };
    const service = new AnalyticsService(repo as unknown as AnalyticsRepository, {} as ConfigService<any, true>);
    const result = await service.stats(1);
    expect(result.sourcePages).toContainEqual({
      host: '페이스북', pages: [{ path: '/ig', label: '인스타그램 링크 경유 · 홈 열람 확인 안 됨', visitors: 6, views: 7 }],
    });
    expect(result.sourcePages).toContainEqual({
      host: '인스타그램 (프로필 링크)', pages: [{ path: '/', label: '홈', visitors: 2, views: 2 }],
    });
  });
});
