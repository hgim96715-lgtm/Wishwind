import { AnalyticsService } from './analytics.service.js';
import type { AnalyticsRepository } from './analytics.repository.js';
import type { ConfigService } from '@nestjs/config';

describe('국가와 언어 전환 기록', () => {
  const createPageView = vi.fn();
  const createLanguageSwitch = vi.fn();
  const repo = { createPageView, createLanguageSwitch } as unknown as AnalyticsRepository;
  const config = { get: () => 'test-secret' } as unknown as ConfigService<any, true>;
  const service = new AnalyticsService(repo, config);
  beforeEach(() => vi.clearAllMocks());

  it('페이지 조회에 검증된 국가 코드만 저장한다', async () => {
    await service.record({ path: '/briefing' }, '203.0.113.2', 'Browser', 'example.com', 'US');
    expect(createPageView).toHaveBeenCalledWith(expect.objectContaining({ country: 'US', path: '/briefing' }));
    await service.record({ path: '/' }, '203.0.113.2', 'Browser', 'example.com', 'invalid');
    expect(createPageView).toHaveBeenLastCalledWith(expect.objectContaining({ country: null }));
  });

  it('언어 전환을 페이지 조회와 분리하여 기록한다', async () => {
    await service.record({ path: '/', event: 'language_switch', language: 'en' }, '203.0.113.2', 'Browser', 'example.com', 'KR');
    expect(createLanguageSwitch).toHaveBeenCalledWith(expect.objectContaining({ language: 'en' }));
    expect(createPageView).not.toHaveBeenCalled();
  });

  it('언어가 없는 전환 이벤트는 저장하지 않는다', async () => {
    expect(await service.record({ path: '/', event: 'language_switch' }, '203.0.113.2', 'Browser', 'example.com')).toEqual({ recorded: false });
    expect(createLanguageSwitch).not.toHaveBeenCalled();
  });
});
