import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export type CardSlide = { image: string; alt: string };
export type CardStory = { id: string; title: string; summary: string; body: string; sourceTitle: string; sourceUrl: string; relatedCaseSlug: string | null; checkedOn: Date; slides: CardSlide[]; isPublished: boolean; publishedAt: Date | null; createdAt: Date; updatedAt: Date };

@Injectable()
export class CardStoriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async caseExists(slug: string) {
    return !!(await this.prisma.case.findUnique({ where: { slug }, select: { id: true } }));
  }

  list(publicOnly: boolean) {
    return this.prisma.$queryRaw<CardStory[]>`SELECT id, title, summary, body, source_title AS "sourceTitle", source_url AS "sourceUrl", related_case_slug AS "relatedCaseSlug", checked_on AS "checkedOn", slides, is_published AS "isPublished", published_at AS "publishedAt", created_at AS "createdAt", updated_at AS "updatedAt" FROM card_stories WHERE (${!publicOnly} OR is_published = true) ORDER BY COALESCE(published_at, created_at) DESC`;
  }

  async find(id: string, publicOnly: boolean) {
    const rows = await this.prisma.$queryRaw<CardStory[]>`SELECT id, title, summary, body, source_title AS "sourceTitle", source_url AS "sourceUrl", related_case_slug AS "relatedCaseSlug", checked_on AS "checkedOn", slides, is_published AS "isPublished", published_at AS "publishedAt", created_at AS "createdAt", updated_at AS "updatedAt" FROM card_stories WHERE id = ${id}::uuid AND (${!publicOnly} OR is_published = true)`;
    return rows[0] ?? null;
  }

  /** 카드 한 장의 이미지만 꺼냄 (슬라이드 전체 base64를 읽지 않게) */
  async findSlideImage(id: string, index: number) {
    const rows = await this.prisma.$queryRaw<{ image: string | null }[]>`SELECT slides->(${index}::int)->>'image' AS image FROM card_stories WHERE id = ${id}::uuid AND is_published = true`;
    return rows[0]?.image ?? null;
  }

  async save(id: string, data: Omit<CardStory, 'id' | 'createdAt' | 'updatedAt' | 'publishedAt' | 'checkedOn'> & { checkedOn: string }) {
    const slides = JSON.stringify(data.slides);
    await this.prisma.$executeRaw`INSERT INTO card_stories (id,title,summary,body,source_title,source_url,related_case_slug,checked_on,slides,is_published,published_at)
      VALUES (${id}::uuid,${data.title},${data.summary},${data.body},${data.sourceTitle},${data.sourceUrl},${data.relatedCaseSlug},${data.checkedOn}::date,${slides}::jsonb,${data.isPublished},CASE WHEN ${data.isPublished} THEN now() ELSE NULL END)
      ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title, summary=EXCLUDED.summary, body=EXCLUDED.body, source_title=EXCLUDED.source_title, source_url=EXCLUDED.source_url, related_case_slug=EXCLUDED.related_case_slug, checked_on=EXCLUDED.checked_on, slides=EXCLUDED.slides, is_published=EXCLUDED.is_published, published_at=CASE WHEN EXCLUDED.is_published THEN COALESCE(card_stories.published_at,now()) ELSE NULL END, updated_at=now()`;
  }
}
