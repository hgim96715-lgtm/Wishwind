import { instagramPostSchema } from './admin-instagram.dto.js';
import { AdminInstagramController } from './admin-instagram.controller.js';
import { AdminInstagramRepository } from './admin-instagram.repository.js';
import { AdminInstagramService } from './admin-instagram.service.js';

const base = { postedOn: '2026-12-01', kind: 'REEL', title: '릴스', srcStory: 12.5, srcSearch: 3 };

describe('릴스 조회 출처', () => {
  it('스토리와 검색 비율을 저장하고 숨긴 기존 항목은 덮어쓰지 않음', async () => {
    const update = vi.fn().mockResolvedValue({});
    const repo = new AdminInstagramRepository({ instagramPost: { update } } as never);
    const controller = new AdminInstagramController(new AdminInstagramService(repo), {} as never);
    await controller.update('id', instagramPostSchema.parse(base));
    const data = update.mock.calls[0][0].data;
    expect(data.srcStory).toBe(12.5);
    expect(data.srcSearch).toBe(3);
    expect(data.retention).toBeUndefined();
    expect(data.srcFollow).toBeUndefined();
  });
  it('백분율 범위 밖의 값은 거부함', () => {
    expect(instagramPostSchema.safeParse({ ...base, srcSearch: 101 }).success).toBe(false);
    expect(instagramPostSchema.safeParse({ ...base, srcStory: -1 }).success).toBe(false);
  });
});
