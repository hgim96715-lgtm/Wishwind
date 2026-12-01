import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { instagramPostSchema } from './instagram/admin-instagram.dto.js';
import { AdminInstagramRepository } from './instagram/admin-instagram.repository.js';
import { AdminInstagramService } from './instagram/admin-instagram.service.js';
import { AdminMissingRepository } from './missing/admin-missing.repository.js';
import { AdminUsersRepository } from './users.repository.js';

describe('관리실 저장소 분리', () => {
  it('인스타 수정에서 이미지를 생략한 경우와 삭제한 경우를 구분한다', async () => {
    const update = vi.fn().mockResolvedValue({});
    const repo = new AdminInstagramRepository({ instagramPost: { update } } as unknown as PrismaService);
    const input = { postedOn: '2026-11-29', kind: 'REEL', title: '사건 기록' };
    await repo.update('post', instagramPostSchema.parse(input));
    await repo.update('post', instagramPostSchema.parse({ ...input, thumbnailData: null }));
    expect(update.mock.calls[0][0].data).not.toHaveProperty('thumbnailData');
    expect(update.mock.calls[1][0].data.thumbnailData).toBeNull();
    expect(update.mock.calls[0][0].data.postedOn.toISOString()).toBe('2026-11-29T00:00:00.000Z');
  });

  it('인스타 목록의 날짜와 이미지 여부를 유지한다', async () => {
    const repo = {
      posts: vi.fn().mockResolvedValue([{ id: 'a', postedOn: new Date('2026-11-29T00:00:00Z') }, { id: 'b', postedOn: new Date('2026-11-28T00:00:00Z') }]),
      featured: vi.fn().mockResolvedValue([{ slug: 'case', title: '사건' }]),
      images: vi.fn().mockResolvedValue([{ id: 'a' }]),
    };
    const result = await new AdminInstagramService(repo as unknown as AdminInstagramRepository).list();
    expect(repo.images).toHaveBeenCalledWith(['a', 'b']);
    expect(result).toEqual({ items: [{ id: 'a', postedOn: '2026-11-29', hasThumbnail: true }, { id: 'b', postedOn: '2026-11-28', hasThumbnail: false }], featured: [{ slug: 'case', title: '사건' }] });
  });

  it('존재하지 않는 대표 사건은 404로 처리한다', async () => {
    const repo = { findCase: vi.fn().mockResolvedValue(null), setFeatured: vi.fn() };
    await expect(new AdminInstagramService(repo as unknown as AdminInstagramRepository).feature('absent', true)).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.setFeatured).not.toHaveBeenCalled();
  });

  it('실종자 목록의 국가·검색 조건과 페이지를 조회와 개수에 적용한다', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const count = vi.fn().mockResolvedValue(0);
    const repo = new AdminMissingRepository({ missingPerson: { findMany, count } } as unknown as PrismaService);
    await repo.list({ q: '김', page: 2, source: 'SAFE182' });
    const where = { status: 'ACTIVE', source: 'SAFE182', name: { contains: '김', mode: 'insensitive' } };
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where, skip: 30, take: 30 }));
    expect(count).toHaveBeenCalledWith({ where });
  });

  it('사용자 목록은 로그인 순서와 페이지 크기를 유지한다', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const count = vi.fn().mockResolvedValue(0);
    const repo = new AdminUsersRepository({ user: { findMany, count } } as unknown as PrismaService);
    await repo.list(3);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ orderBy: [{ lastLoginAt: 'desc' }, { id: 'desc' }], skip: 60, take: 30 }));
  });
});
