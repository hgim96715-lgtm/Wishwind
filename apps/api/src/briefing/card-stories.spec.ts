import { NotFoundException } from '@nestjs/common';
import { CardStoriesController } from './card-stories.controller.js';
import type { CardStoriesRepository } from './card-stories.repository.js';

describe('공개 카드뉴스', () => {
  const story = { id: '123', title: '제목', summary: '소개', body: '본문', sourceTitle: '출처', sourceUrl: 'https://example.com', checkedOn: new Date('2026-12-03'), slides: [{ image: 'data:image/webp;base64,UklGRg==', alt: '표지' }], isPublished: true, publishedAt: new Date(), createdAt: new Date(), updatedAt: new Date() };
  it('목록에 이미지 원본 대신 공개 이미지 주소를 돌려줌', async () => {
    const repo = { list: vi.fn().mockResolvedValue([story]) };
    const result = await new CardStoriesController(repo as unknown as CardStoriesRepository).list();
    expect(repo.list).toHaveBeenCalledWith(true);
    expect(result[0].slides).toEqual([{ alt: '표지', url: '/api/card-stories/123/images/0' }]);
  });
  it('공개되지 않은 이야기는 본문과 이미지를 반환하지 않음', async () => {
    const repo = { find: vi.fn().mockResolvedValue(null) };
    const controller = new CardStoriesController(repo as unknown as CardStoriesRepository);
    await expect(controller.get('id')).rejects.toBeInstanceOf(NotFoundException);
    await expect(controller.image('id', 0, {} as never)).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.find).toHaveBeenCalledWith('id', true);
  });
});
