import { Injectable } from '@nestjs/common';
import { InquiryKind, UserContentStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';

type PathRow = { path: string; views: number; visitors: number };


@Injectable()
export class AnalyticsRepository {
  constructor(private readonly prisma: PrismaService) {}

  createPageView(data: { path: string; visitorHash: string; referrerHost: string | null; country: string | null; lang: string | null; device: string | null; os: string | null }) {
    return this.prisma.pageView.create({ data });
  }

  async createEngagement(path: string, kind: 'DWELL_30' | 'SCROLL_90' | 'SUPPORT_CLICK', visitorHash: string) {
    await this.prisma.$executeRaw`
      INSERT INTO page_engagements (id, path, kind, visitor_hash)
      VALUES (gen_random_uuid(), ${path}, ${kind}::"PageEngagementKind", ${visitorHash})
      ON CONFLICT (path, kind, visitor_hash) DO NOTHING`;
  }

  /** 응원 링크를 누른 사람 수 (페이지별). 같은 사람이 같은 날 같은 페이지에서 여러 번 눌러도 1건 */
  supportClicks(since: Date) {
    return this.prisma.$queryRaw<{ path: string; clicks: number }[]>`
      SELECT path, count(*)::int AS clicks
      FROM page_engagements
      WHERE created_at >= ${since} AND kind = 'SUPPORT_CLICK'
      GROUP BY path
      ORDER BY clicks DESC
      LIMIT 20`;
  }

  engagement(since: Date) {
    return this.prisma.$queryRaw<{ path: string; visitors: number; dwell: number; scroll: number }[]>`
      SELECT v.path, v.visitors,
             coalesce(e.dwell, 0)::int AS dwell, coalesce(e.scroll, 0)::int AS scroll
      FROM (
        SELECT path, count(DISTINCT visitor_hash)::int AS visitors
        FROM page_views WHERE created_at >= ${since} AND path LIKE '/cases/%'
        GROUP BY path
      ) v
      LEFT JOIN (
        SELECT path,
               count(*) FILTER (WHERE kind = 'DWELL_30') AS dwell,
               count(*) FILTER (WHERE kind = 'SCROLL_90') AS scroll
        FROM page_engagements WHERE created_at >= ${since}
        GROUP BY path
      ) e ON e.path = v.path
      ORDER BY v.visitors DESC
      LIMIT 20`;
  }

  createLanguageSwitch(data: { visitorHash: string; language: string }) {
    return this.prisma.languageSwitch.create({ data });
  }

  countries(since: Date) {
    return this.prisma.$queryRaw<{ country: string | null; visitors: number; views: number }[]>`
      SELECT country, count(DISTINCT visitor_hash)::int AS visitors, count(*)::int AS views
      FROM page_views WHERE created_at >= ${since} AND path NOT IN ('/ig', '/fb', '/threads', '/x', '/yt')
      GROUP BY country ORDER BY visitors DESC, views DESC`;
  }

  countryPages(since: Date) {
    return this.prisma.$queryRaw<{ country: string; path: string; visitors: number; views: number }[]>`
      SELECT country, path, count(DISTINCT visitor_hash)::int AS visitors, count(*)::int AS views
      FROM page_views WHERE created_at >= ${since} AND country IS NOT NULL AND path NOT IN ('/ig', '/fb', '/threads', '/x', '/yt')
      GROUP BY country, path ORDER BY views DESC, visitors DESC`;
  }

  languageSwitches(since: Date) {
    return this.prisma.$queryRaw<{ language: string; switches: number; visitors: number }[]>`
      SELECT language, count(*)::int AS switches, count(DISTINCT visitor_hash)::int AS visitors
      FROM language_switches WHERE created_at >= ${since} GROUP BY language`;
  }

  daily(since: Date) {
    return this.prisma.$queryRaw<{ day: string; views: number; visitors: number }[]>`
      SELECT to_char((created_at AT TIME ZONE 'Asia/Seoul')::date, 'YYYY-MM-DD') AS day,
             count(*)::int AS views,
             count(DISTINCT visitor_hash)::int AS visitors
      FROM page_views
      WHERE created_at >= ${since}
      GROUP BY 1
      ORDER BY 1`;
  }

  /** 사건 상세는 "많이 본 페이지"를 다 차지하므로 topCases로 따로 모음 */
  topPaths(since: Date) {
    return this.prisma.$queryRaw<PathRow[]>`
      SELECT path, count(*)::int AS views, count(DISTINCT visitor_hash)::int AS visitors
      FROM page_views
      WHERE created_at >= ${since} AND path NOT LIKE '/cases/%' AND path NOT IN ('/ig', '/fb', '/threads', '/x', '/yt')
      GROUP BY path
      ORDER BY views DESC
      LIMIT 15`;
  }

  topCases(since: Date) {
    return this.prisma.$queryRaw<PathRow[]>`
      SELECT path, count(*)::int AS views, count(DISTINCT visitor_hash)::int AS visitors
      FROM page_views
      WHERE created_at >= ${since} AND path LIKE '/cases/%'
      GROUP BY path
      ORDER BY views DESC
      LIMIT 10`;
  }

  journeys(since: Date) {
    return this.prisma.$queryRaw<{ firstAt: Date; lastAt: Date; country: string | null; lang: string | null; device: string | null; os: string | null; host: string | null; paths: string[]; views: number }[]>`
      SELECT min(created_at) AS "firstAt", max(created_at) AS "lastAt",
             max(country) AS country, max(lang) AS lang, max(device) AS device, max(os) AS os,
             (array_agg(referrer_host ORDER BY created_at, id))[1] AS host,
             (array_agg(path ORDER BY created_at, id))[1:30] AS paths,
             count(*)::int AS views
      FROM page_views
      WHERE created_at >= ${since}
      GROUP BY visitor_hash
      ORDER BY min(created_at) DESC
      LIMIT 80`;
  }

  referrers(since: Date) {
    return this.prisma.$queryRaw<{ host: string; views: number }[]>`
      SELECT referrer_host AS host, count(*)::int AS views
      FROM page_views
      WHERE created_at >= ${since} AND referrer_host IS NOT NULL
      GROUP BY referrer_host
      ORDER BY views DESC
      LIMIT 10`;
  }

  /** 방문자(하루 단위)마다 처음 연 페이지와 들어온 곳 */
  firstVisits(since: Date) {
    return this.prisma.$queryRaw<{ path: string; host: string | null }[]>`
      SELECT DISTINCT ON (visitor_hash) path, referrer_host AS host
      FROM page_views
      WHERE created_at >= ${since}
      ORDER BY visitor_hash, created_at, id`;
  }

  /** 하루 단위 방문자 중 한 종류의 페이지만 연 수. 실제 이탈·세션 종료는 측정하지 않음 */
  async singlePageVisitors(since: Date) {
    const rows = await this.prisma.$queryRaw<{ n: number }[]>`
      SELECT count(*)::int AS n FROM (
        SELECT visitor_hash FROM page_views WHERE created_at >= ${since}
        GROUP BY visitor_hash HAVING count(DISTINCT path) FILTER (WHERE path NOT IN ('/ig', '/fb', '/threads', '/x', '/yt')) = 1
      ) t`;
    return rows[0]?.n ?? 0;
  }

  /** 들어온 곳별 하루 단위 방문자와 한 종류의 페이지만 연 수 */
  sourceBounce(since: Date) {
    return this.prisma.$queryRaw<{ host: string; visitors: number; single: number; homeOnly: number; unknown: number; multiple: number }[]>`
      WITH v AS (
        SELECT visitor_hash,
               (array_agg(path ORDER BY created_at, id) FILTER (WHERE path NOT IN ('/ig', '/fb', '/threads', '/x', '/yt')))[1] AS landing,
               coalesce((array_agg(referrer_host ORDER BY created_at, id))[1], '') AS host,
               count(DISTINCT path) FILTER (WHERE path NOT IN ('/ig', '/fb', '/threads', '/x', '/yt'))::int AS distinct_paths
        FROM page_views
        WHERE created_at >= ${since}
        GROUP BY visitor_hash
      )
      SELECT host,
             count(*)::int AS visitors,
             (count(*) FILTER (WHERE distinct_paths = 1))::int AS single,
             (count(*) FILTER (WHERE distinct_paths = 0))::int AS unknown,
             (count(*) FILTER (WHERE distinct_paths > 1))::int AS multiple,
             (count(*) FILTER (WHERE distinct_paths = 1 AND landing = '/'))::int AS "homeOnly"
      FROM v
      GROUP BY host
      ORDER BY visitors DESC
      LIMIT 12`;
  }

  /** 처음 유입된 곳별로 하루 단위 방문자가 연 페이지와 조회 횟수 */
  sourcePages(since: Date) {
    return this.prisma.$queryRaw<{ host: string | null; path: string; visitors: number; views: number }[]>`
      WITH entries AS (
        SELECT DISTINCT ON (visitor_hash) visitor_hash, referrer_host AS host
        FROM page_views
        WHERE created_at >= ${since}
        ORDER BY visitor_hash, created_at, id
      ), visits AS (
        SELECT e.host, p.visitor_hash, p.path
        FROM page_views p JOIN entries e ON e.visitor_hash = p.visitor_hash
        WHERE p.created_at >= ${since}
      )
      SELECT host, path, count(DISTINCT visitor_hash)::int AS visitors, count(*)::int AS views
      FROM visits GROUP BY host, path ORDER BY visitors DESC, views DESC`;
  }

  /** 한국 시간 시각(0~23시)별 조회수 */
  hourly(since: Date) {
    return this.prisma.$queryRaw<{ hour: number; views: number }[]>`
      SELECT extract(hour FROM created_at AT TIME ZONE 'Asia/Seoul')::int AS hour, count(*)::int AS views
      FROM page_views
      WHERE created_at >= ${since}
      GROUP BY 1
      ORDER BY 1`;
  }

  rooms(since: Date) {
    return this.prisma.$queryRaw<{ room: string; views: number }[]>`
      SELECT coalesce(nullif(split_part(path, '/', 2), ''), 'home') AS room, count(*)::int AS views
      FROM page_views
      WHERE created_at >= ${since} AND path NOT IN ('/ig', '/fb', '/threads', '/x', '/yt')
      GROUP BY 1
      ORDER BY views DESC`;
  }

  async since(start: Date) {
    const rows = await this.prisma.$queryRaw<{ views: number; visitors: number }[]>`
      SELECT count(*)::int AS views, count(DISTINCT visitor_hash)::int AS visitors
      FROM page_views
      WHERE created_at >= ${start}`;
    return rows[0] ?? { views: 0, visitors: 0 };
  }

  caseTitles(slugs: string[]) {
    if (slugs.length === 0) return Promise.resolve([]);
    return this.prisma.case.findMany({ where: { slug: { in: slugs } }, select: { slug: true, title: true } });
  }

  participation(since: Date) {
    const created = { createdAt: { gte: since } };
    return Promise.all([
      this.prisma.userAnswer.count({ where: created }),
      this.prisma.userQuestion.count({ where: created }),
      this.prisma.sentenceVote.count({ where: created }),
      this.prisma.caseRemember.count({ where: created }),
      this.prisma.inquiry.count({ where: { ...created, kind: { not: InquiryKind.FEEDBACK } } }),
      this.prisma.inquiry.count({ where: { ...created, kind: InquiryKind.FEEDBACK } }),
      this.prisma.userAnswer.count({
        where: { ...created, status: { in: [UserContentStatus.BLOCKED, UserContentStatus.HIDDEN] } },
      }),
    ]).then(([answers, questions, votes, remembers, inquiries, feedback, blockedAnswers]) => ({
      answers,
      questions,
      votes,
      remembers,
      inquiries,
      feedback,
      blockedAnswers,
    }));
  }

  /** 현재 남아 있는 투표를 최초 참여일 기준으로 집계. 변경 이력은 저장하지 않음. */
  sentenceVoteBreakdown(since: Date) {
    return this.prisma.$queryRaw<{ sentenceId: string; caseSlug: string; caseTitle: string; penalty: string | null; agree: number; disagree: number; lenient: number; harsh: number; unspecified: number; total: number }[]>`
      SELECT s.id AS "sentenceId", c.slug AS "caseSlug", c.title AS "caseTitle", s.penalty,
        count(*) FILTER (WHERE v.choice = 'AGREE')::int AS agree,
        count(*) FILTER (WHERE v.choice = 'DISAGREE')::int AS disagree,
        count(*) FILTER (WHERE v.choice = 'DISAGREE' AND v.direction = 'TOO_LENIENT')::int AS lenient,
        count(*) FILTER (WHERE v.choice = 'DISAGREE' AND v.direction = 'TOO_HARSH')::int AS harsh,
        count(*) FILTER (WHERE v.choice = 'DISAGREE' AND v.direction IS NULL)::int AS unspecified,
        count(*)::int AS total
      FROM sentence_votes v
      JOIN sentences s ON s.id = v.sentence_id
      JOIN suspects p ON p.id = s.suspect_id
      JOIN cases c ON c.id = p.case_id
      WHERE v.created_at >= ${since}
      GROUP BY s.id, c.slug, c.title, s.penalty
      ORDER BY total DESC, c.title, s.id
      LIMIT 30`;
  }

  rememberBreakdown(since: Date) {
    return this.prisma.$queryRaw<{ caseSlug: string; caseTitle: string | null; total: number }[]>`
      SELECT r.case_slug AS "caseSlug", c.title AS "caseTitle", count(*)::int AS total
      FROM case_remembers r LEFT JOIN cases c ON c.slug = r.case_slug
      WHERE r.created_at >= ${since}
      GROUP BY r.case_slug, c.title
      ORDER BY total DESC, r.case_slug
      LIMIT 30`;
  }

  async topAnsweredQuestions(since: Date) {
    const grouped = await this.prisma.userAnswer.groupBy({
      by: ['questionId'],
      where: {
        createdAt: { gte: since },
        status: UserContentStatus.PUBLISHED,
        question: { case: { isPublished: true } },
      },
      _count: true,
      _sum: { empathyCount: true },
      orderBy: { _count: { questionId: 'desc' } },
      take: 20,
    });
    if (grouped.length === 0) return [];

    const questions = await this.prisma.unsolvedQuestion.findMany({
      where: { id: { in: grouped.map((row) => row.questionId) }, case: { isPublished: true } },
      select: { id: true, question: true, case: { select: { slug: true, title: true } } },
    });
    const byId = new Map(questions.map((question) => [question.id, question]));

    return grouped.flatMap((row) => {
      const question = byId.get(row.questionId);
      return question
        ? [{
            questionId: question.id,
            question: question.question,
            caseSlug: question.case.slug,
            caseTitle: question.case.title,
            answers: row._count,
            empathy: row._sum.empathyCount ?? 0,
          }]
        : [];
    });
  }
}
