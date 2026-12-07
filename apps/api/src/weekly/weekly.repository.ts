import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface PickRow {
  id: string;
  weekStart: Date;
  question: string;
  choices: string[];
  note: string | null;
  questionEn: string | null;
  choicesEn: string[] | null;
  noteEn: string | null;
  caseId: string;
  slug: string;
  title: string;
  summary: string;
  status: string;
  category: string;
  country: string;
  occurredAt: Date | null;
}

/** 한국 시간 기준 이번 주 월요일 (DB 세션은 UTC) */
const THIS_WEEK = "(date_trunc('week', now() AT TIME ZONE 'Asia/Seoul'))::date";

/**
 * 새 표(weekly_picks·weekly_votes)는 원시 SQL로 다룸.
 * 마이그레이션 SQL과 schema.prisma 모델은 함께 두었으므로 나중에 Prisma 모델 쿼리로 바꿔도 됨
 */
@Injectable()
export class WeeklyRepository {
  constructor(readonly prisma: PrismaService) {}

  async current(): Promise<PickRow | null> {
    const rows = await this.prisma.$queryRawUnsafe<PickRow[]>(
      `SELECT p.id, p.week_start AS "weekStart", p.question, p.choices, p.note,
              p.question_en AS "questionEn", p.choices_en AS "choicesEn", p.note_en AS "noteEn", p.case_id AS "caseId",
              c.slug, c.title, c.summary, c.status::text AS status, c.category::text AS category,
              c.country::text AS country, c.occurred_at AS "occurredAt"
         FROM weekly_picks p JOIN cases c ON c.id = p.case_id
        WHERE p.week_start = ${THIS_WEEK} AND c.is_published = true
        LIMIT 1`,
    );
    return rows[0] ?? null;
  }

  async isCurrent(pickId: string) {
    const rows = await this.prisma.$queryRawUnsafe<{ id: string }[]>(
      `SELECT p.id FROM weekly_picks p JOIN cases c ON c.id = p.case_id
        WHERE p.id = $1::uuid AND p.week_start = ${THIS_WEEK} AND c.is_published = true`,
      pickId,
    );
    return rows.length > 0;
  }

  async counts(pickIds: string[]) {
    if (pickIds.length === 0) return [];
    return this.prisma.$queryRaw<{ pickId: string; choice: number; n: number }[]>`
      SELECT pick_id AS "pickId", choice, count(*)::int AS n
        FROM weekly_votes WHERE pick_id = ANY(${pickIds}::uuid[])
       GROUP BY pick_id, choice`;
  }

  async myChoice(pickId: string, voterId: string) {
    const rows = await this.prisma.$queryRaw<{ choice: number }[]>`
      SELECT choice FROM weekly_votes WHERE pick_id = ${pickId}::uuid AND voter_id = ${voterId}::uuid`;
    return rows[0]?.choice ?? null;
  }

  vote(pickId: string, voterId: string, choice: number) {
    return this.prisma.$executeRaw`
      INSERT INTO weekly_votes (id, pick_id, voter_id, choice)
      VALUES (gen_random_uuid(), ${pickId}::uuid, ${voterId}::uuid, ${choice})
      ON CONFLICT (pick_id, voter_id) DO UPDATE SET choice = EXCLUDED.choice`;
  }

  unvote(pickId: string, voterId: string) {
    return this.prisma.$executeRaw`
      DELETE FROM weekly_votes WHERE pick_id = ${pickId}::uuid AND voter_id = ${voterId}::uuid`;
  }

  // ---- 관리실 ----

  recent(limit = 12) {
    return this.prisma.$queryRaw<PickRow[]>`
      SELECT p.id, p.week_start AS "weekStart", p.question, p.choices, p.note,
              p.question_en AS "questionEn", p.choices_en AS "choicesEn", p.note_en AS "noteEn", p.case_id AS "caseId",
             c.slug, c.title, c.summary, c.status::text AS status, c.category::text AS category,
             c.country::text AS country, c.occurred_at AS "occurredAt"
        FROM weekly_picks p JOIN cases c ON c.id = p.case_id
       ORDER BY p.week_start DESC
       LIMIT ${limit}`;
  }

  publishedCases() {
    return this.prisma.case.findMany({
      where: { isPublished: true },
      select: { slug: true, title: true },
      orderBy: { title: 'asc' },
    });
  }

  findPublishedCaseId(slug: string) {
    return this.prisma.case.findFirst({ where: { slug, isPublished: true }, select: { id: true } });
  }

  /** 같은 주에 이미 정한 사건이 있으면 바꿈. 사건·보기가 바뀌면 그 주의 표는 의미가 달라지므로 지움 */
  async upsert(input: { weekStart: string; caseId: string; question: string; choices: string[]; note: string | null }) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.$queryRaw<{ id: string; caseId: string; choices: string[] }[]>`
        SELECT id, case_id AS "caseId", choices FROM weekly_picks WHERE week_start = ${input.weekStart}::date`;
      const prev = before[0];
      const reset = Boolean(prev && (prev.caseId !== input.caseId || prev.choices.join('\u0000') !== input.choices.join('\u0000')));
      if (prev && reset) {
        await tx.$executeRaw`DELETE FROM weekly_votes WHERE pick_id = ${prev.id}::uuid`;
      }
      await tx.$executeRaw`
        INSERT INTO weekly_picks (id, week_start, case_id, question, choices, note, updated_at)
        VALUES (gen_random_uuid(), ${input.weekStart}::date, ${input.caseId}::uuid, ${input.question},
                ${input.choices}::varchar(80)[], ${input.note}, now())
        ON CONFLICT (week_start) DO UPDATE
          SET case_id = EXCLUDED.case_id, question = EXCLUDED.question, choices = EXCLUDED.choices,
              note = EXCLUDED.note, question_en = NULL, choices_en = NULL, note_en = NULL, updated_at = now()`;
      return { resetVotes: reset };
    });
  }

  setEnglish(id: string, en: { question: string; choices: string[]; note: string | null }) {
    return this.prisma.$executeRaw`
      UPDATE weekly_picks SET question_en = ${en.question}, choices_en = ${en.choices}::varchar(160)[], note_en = ${en.note}
       WHERE id = ${id}::uuid`;
  }

  remove(weekStart: string) {
    return this.prisma.$executeRaw`DELETE FROM weekly_picks WHERE week_start = ${weekStart}::date`;
  }
}
