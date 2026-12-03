import { createHash } from 'node:crypto';
import { CasesController } from './cases.controller.js';
import { CasesService } from './cases.service.js';

describe('reel image conditional requests', () => {
  it('공개 여부를 다시 확인한 뒤 내용이 같으면 이미지 본문 없이 응답함', async () => {
    const image = Buffer.from('image');
    const service = { reelThumbnail: vi.fn().mockResolvedValue(image) };
    const controller = new CasesController(service as unknown as CasesService);
    const response = { set: vi.fn(), status: vi.fn().mockReturnThis(), end: vi.fn(), send: vi.fn() };
    const tag = `"${createHash('sha256').update(image).digest('base64url')}"`;
    await controller.reelImage('id', tag, response as never);
    expect(service.reelThumbnail).toHaveBeenCalledWith('id');
    expect(response.status).toHaveBeenCalledWith(304);
    expect(response.send).not.toHaveBeenCalled();
  });

  it('비공개로 바뀐 이미지는 일치하는 태그가 와도 304를 반환하지 않음', async () => {
    const service = { reelThumbnail: vi.fn().mockRejectedValue(new Error('not found')) };
    const controller = new CasesController(service as unknown as CasesService);
    const response = { set: vi.fn(), status: vi.fn(), end: vi.fn(), send: vi.fn() };
    await expect(controller.reelImage('id', '"old"', response as never)).rejects.toThrow();
    expect(response.status).not.toHaveBeenCalled();
  });
});
