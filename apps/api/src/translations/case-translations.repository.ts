import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { TranslationContent, TranslationLocale } from './case-translation.content.js';

const byOrder = { sortOrder: 'asc' } as const;

/** 번역할 칸만 고름 */
const translatableSelect = {
  id: true,
  slug: true,
  country: true,
  title: true,
  summary: true,
  overview: true,
  location: true,
  victimCountNote: true,
  imageAlt: true,
  overviewLinkLabel: true,
  timeline: { orderBy: byOrder, select: { id: true, title: true, description: true } },
  victims: { orderBy: byOrder, select: { id: true, name: true, alias: true, description: true } },
  suspects: {
    orderBy: byOrder,
    select: {
      id: true,
      name: true,
      alias: true,
      description: true,
      charges: true,
      identityDisclosureAgency: true,
      photoSourceAgency: true,
      sentences: { select: { id: true, courtName: true, penalty: true, verdict: true } },
    },
  },
  suspiciousCircumstances: { orderBy: byOrder, select: { id: true, title: true, description: true } },
  unsolvedQuestions: { orderBy: byOrder, select: { id: true, question: true, description: true, answer: true } },
  changes: { orderBy: byOrder, select: { id: true, name: true, description: true } },
  relatedContents: { orderBy: byOrder, select: { id: true, note: true } },
} satisfies Prisma.CaseSelect;

export type TranslatableRow = Prisma.CaseGetPayload<{ select: typeof translatableSelect }>;

@Injectable()
export class CaseTranslationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** 공개된 사건 전체 (번역 대상). 많아야 수백 건 */
  findPublishedTranslatable() {
    return this.prisma.case.findMany({ where: { isPublished: true }, select: translatableSelect, orderBy: { updatedAt: 'desc' } });
  }

  findTranslatable(caseId: string) {
    return this.prisma.case.findUnique({ where: { id: caseId }, select: translatableSelect });
  }

  /** 인스타 릴스·유튜브에서 다룬 사건 주소 (최근 올린 순). 번역을 이 사건부터 함 */
  async reelSlugs() {
    const posts = await this.prisma.instagramPost.findMany({
      where: { caseSlug: { not: null } },
      orderBy: [{ postedOn: 'desc' }, { id: 'desc' }],
      select: { caseSlug: true },
    });
    return [...new Set(posts.flatMap((p) => p.caseSlug ?? []))];
  }

  async findContents(caseIds: string[], locale: TranslationLocale): Promise<Map<string, TranslationContent>> {
    if (caseIds.length === 0) return new Map<string, TranslationContent>();
    const rows = await this.prisma.caseTranslation.findMany({
      where: { caseId: { in: caseIds }, locale },
      select: { caseId: true, content: true },
    });
    return new Map(rows.map((r: { caseId: string; content: unknown }) => [r.caseId, r.content as TranslationContent]));
  }

  async findContent(caseId: string, locale: TranslationLocale): Promise<{ content: TranslationContent; updatedAt: Date } | null> {
    const row = await this.prisma.caseTranslation.findUnique({
      where: { caseId_locale: { caseId, locale } },
      select: { content: true, updatedAt: true },
    });
    return row ? { content: row.content as TranslationContent, updatedAt: row.updatedAt } : null;
  }

  save(caseId: string, locale: TranslationLocale, content: TranslationContent, model: string) {
    const data = { content: content as Prisma.InputJsonValue, model };
    return this.prisma.caseTranslation.upsert({
      where: { caseId_locale: { caseId, locale } },
      create: { caseId, locale, ...data },
      update: data,
    });
  }
}
