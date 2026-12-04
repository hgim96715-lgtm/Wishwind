import { AnalyticsService } from './analytics.service.js';
import type { AnalyticsRepository } from './analytics.repository.js';
import type { ConfigService } from '@nestjs/config';

describe('공개 SNS 통계', () => {
  it('최초 유입을 채널별 합계만 공개하고 같은 날 중복 조회를 합친다', async () => {
    const firstVisits = vi.fn().mockResolvedValue([
      { host: 'utm:ig', path: '/' }, { host: 'l.instagram.com', path: '/cases' },
      { host: 'm.facebook.com', path: '/' }, { host: 'utm:youtube_shorts', path: '/' },
      { host: 'youtube.com', path: '/' }, { host: null, path: '/' },
    ]);
    const service = new AnalyticsService({ firstVisits } as unknown as AnalyticsRepository, {} as ConfigService<any, true>);
    const [a, b] = await Promise.all([service.publicSocial(), service.publicSocial()]);
    expect(a).toEqual(b);
    expect(a.counts).toEqual({ instagram: 2, facebook: 1, youtube: 2 });
    expect(Object.keys(a).sort()).toEqual(['counts', 'periodEnd', 'periodStart', 'updatedAt']);
    expect(firstVisits).toHaveBeenCalledTimes(1);
  });

  it('조회 실패 후 다시 시도할 수 있다', async () => {
    const firstVisits = vi.fn().mockRejectedValueOnce(new Error('db')).mockResolvedValueOnce([]);
    const service = new AnalyticsService({ firstVisits } as unknown as AnalyticsRepository, {} as ConfigService<any, true>);
    await expect(service.publicSocial()).rejects.toThrow();
    await expect(service.publicSocial()).resolves.toMatchObject({ counts: { instagram: 0, facebook: 0, youtube: 0 } });
  });
});
