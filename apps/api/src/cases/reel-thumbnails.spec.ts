import { describe, expect, it, vi } from 'vitest';
import { CasesRepository } from './cases.repository.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function setup(post: { caseSlug: string | null; thumbnailData: string | null } | null, visible: boolean) {
  const prisma = {
    instagramPost: { findFirst: vi.fn().mockResolvedValue(post) },
    case: { findFirst: vi.fn().mockResolvedValue(visible ? { id: 'case' } : null) },
  };
  return { repo: new CasesRepository(prisma as unknown as PrismaService), prisma };
}

describe('릴스 이미지 공개 범위', () => {
  it('공개 사건에 연결된 이미지만 반환한다', async () => {
    const data = 'data:image/webp;base64,UklGRjAwMDBXRUJQ';
    const { repo, prisma } = setup({ caseSlug: 'test-case', thumbnailData: data }, true);
    await expect(repo.findReelThumbnail('post-id')).resolves.toBe(data);
    expect(prisma.case.findFirst).toHaveBeenCalledWith({ where: { slug: 'test-case', isPublished: true }, select: { id: true } });
  });
  it('비공개 사건이나 연결이 없는 이미지를 반환하지 않는다', async () => {
    await expect(setup({ caseSlug: 'private', thumbnailData: 'image' }, false).repo.findReelThumbnail('post-id')).resolves.toBeNull();
    await expect(setup(null, true).repo.findReelThumbnail('post-id')).resolves.toBeNull();
  });
});
