import { describe, expect, it, vi } from 'vitest';
import { CasesRepository } from './cases.repository.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function setup() {
  const db = {
    $queryRaw: vi.fn().mockResolvedValue([{ id: 'matching-case' }]),
    case: { findMany: vi.fn().mockResolvedValue([]) },
  };
  return { db, repo: new CasesRepository(db as unknown as PrismaService) };
}

describe('case search visibility and parameter binding', () => {
  it('keeps publication and country filters after normalized matching', async () => {
    const { db, repo } = setup();
    await repo.findPage({ q: '미라발 자매', country: 'OTHER', take: 20 }, false);
    expect(db.case.findMany.mock.calls[0][0].where).toMatchObject({
      isPublished: true, country: { in: ['OTHER', 'CN'] }, id: { in: ['matching-case'] },
    });
    const query = db.$queryRaw.mock.calls[0][0];
    expect(query.values).toContain('미라발자매');
    expect(query.values).toContain('ACQUITTED');
    expect(query.values).toContain('CLEARED');
  });

  it('excludes ongoing cases even when requested explicitly', async () => {
    const { db, repo } = setup();
    await repo.findPage({ status: 'IN_PROGRESS', take: 20 }, false);
    expect(db.case.findMany.mock.calls[0][0].where).toMatchObject({
      isPublished: true, status: 'IN_PROGRESS', AND: [{ status: { notIn: ['IN_PROGRESS', 'ON_TRIAL'] } }],
    });
  });

  it('excludes cases still on trial from public results', async () => {
    const { db, repo } = setup();
    await repo.findPage({ status: 'ON_TRIAL', take: 20 }, false);
    expect(db.case.findMany.mock.calls[0][0].where).toMatchObject({
      status: 'ON_TRIAL', AND: [{ status: { notIn: ['IN_PROGRESS', 'ON_TRIAL'] } }],
    });
  });

  it('binds punctuation as literal search text instead of SQL or wildcard syntax', async () => {
    const { db, repo } = setup();
    const q = "%' OR 1=1 --";
    await repo.findPage({ q, take: 20 }, false);
    const query = db.$queryRaw.mock.calls[0][0];
    expect(query.values).toContain("%'or1=1--");
    expect(query.sql).not.toContain(q);
  });

  it('does not turn an empty search result into an unfiltered list', async () => {
    const { db, repo } = setup();
    db.$queryRaw.mockResolvedValue([]);
    await repo.findPage({ q: '없는사건', take: 20 }, false);
    expect(db.case.findMany.mock.calls[0][0].where.id).toEqual({ in: [] });
  });
});


describe('reel case listing', () => {
  it('returns all visible cases in latest reel order, deduplicated beyond 20 posts', async () => {
    const posts = Array.from({ length: 25 }, (_, i) => ({ id: `post-${i}`, caseSlug: i === 1 ? 'case-0' : `case-${i}`, updatedAt: new Date('2026-01-01') }));
    const db = {
      instagramPost: { findMany: vi.fn().mockResolvedValueOnce(posts).mockResolvedValueOnce([{ id: 'post-0' }]) },
      case: { findMany: vi.fn().mockResolvedValue(posts.filter((p) => p.caseSlug !== 'case-3').map((p) => ({ slug: p.caseSlug }))) },
    };
    const repo = new CasesRepository(db as unknown as PrismaService);
    const result = await repo.findReelCases(false, null);
    expect(db.instagramPost.findMany.mock.calls[0][0]).not.toHaveProperty('take');
    expect(db.case.findMany.mock.calls[0][0].where).toMatchObject({ isPublished: true });
    expect(result.map((row) => row.slug)).toEqual(posts.map((p) => p.caseSlug).filter((slug, i, all) => slug !== 'case-3' && all.indexOf(slug) === i));
    expect(result[0].thumbnailPostId).toBe('post-0');
    expect(result.at(-1)?.slug).toBe('case-24');
  });
});
