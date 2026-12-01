import { AdminMissingController } from './admin-missing.controller.js';
import { AdminMissingRepository } from './admin-missing.repository.js';
import { AdminMissingService } from './admin-missing.service.js';

describe('실종자 관리 출처 구분', () => {
  it('한국 자료 필터와 이름 검색을 DB에 함께 적용함', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const count = vi.fn().mockResolvedValue(0);
    const repo = new AdminMissingRepository({ missingPerson: { findMany, count } } as never);
    const controller = new AdminMissingController(new AdminMissingService(repo));
    await controller.list({ source: 'SAFE182', q: '김', page: 2 });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { status: 'ACTIVE', source: 'SAFE182', name: { contains: '김', mode: 'insensitive' } }, skip: 30 }));
    expect(count).toHaveBeenCalledWith({ where: { status: 'ACTIVE', source: 'SAFE182', name: { contains: '김', mode: 'insensitive' } } });
  });
  it('전체 자료를 고르면 출처를 제한하지 않음', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const count = vi.fn().mockResolvedValue(0);
    const repo = new AdminMissingRepository({ missingPerson: { findMany, count } } as never);
    const controller = new AdminMissingController(new AdminMissingService(repo));
    await controller.list({ source: 'ALL', q: '', page: 1 });
    expect(count).toHaveBeenCalledWith({ where: { status: 'ACTIVE' } });
  });
});
