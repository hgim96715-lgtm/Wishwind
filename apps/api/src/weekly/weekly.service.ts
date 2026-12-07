import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { assertNotBlocked } from '../common/voter/blocked-voter.js';
import type { WeeklyPickInput } from './dto/weekly.dto.js';
import { WeeklyRepository, type PickRow } from './weekly.repository.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const isoDay = (d: Date) => d.toISOString().slice(0, 10);

function tally(pick: PickRow, counts: { pickId: string; choice: number; n: number }[]) {
  const votes = pick.choices.map((_, i) => counts.find((c) => c.pickId === pick.id && c.choice === i)?.n ?? 0);
  return { votes, total: votes.reduce((a, b) => a + b, 0) };
}

function base(pick: PickRow) {
  return {
    id: pick.id,
    weekStart: isoDay(pick.weekStart),
    weekEnd: isoDay(new Date(pick.weekStart.getTime() + 6 * DAY_MS)),
    question: pick.question,
    choices: pick.choices,
    note: pick.note,
    case: {
      slug: pick.slug,
      title: pick.title,
      summary: pick.summary,
      status: pick.status,
      category: pick.category,
      country: pick.country,
      occurredAt: pick.occurredAt ? isoDay(pick.occurredAt) : null,
    },
  };
}

@Injectable()
export class WeeklyService {
  constructor(private readonly repo: WeeklyRepository) {}

  /**
   * 이번 주의 사건 파일. 고르기 전에는 다른 사람의 선택을 보여 주지 않아 휩쓸리지 않게 함.
   * 참여 인원(total)은 고르기 전에도 보여 줌 → "벌써 N명이 참여했다"가 참여 이유가 됨
   */
  async current(voterId: string | undefined) {
    const pick = await this.repo.current();
    if (!pick) return { pick: null };
    const [counts, myChoice] = await Promise.all([
      this.repo.counts([pick.id]),
      voterId ? this.repo.myChoice(pick.id, voterId) : null,
    ]);
    const { votes, total } = tally(pick, counts);
    return { pick: { ...base(pick), total, myChoice, votes: myChoice === null ? null : votes } };
  }

  async vote(pickId: string, voterId: string, choice: number) {
    if (!(await this.repo.isCurrent(pickId))) throw new NotFoundException('이번 주 질문이 아닙니다. 새로고침해 주세요.');
    await assertNotBlocked(this.repo.prisma, voterId);
    const pick = await this.repo.current();
    if (!pick || choice >= pick.choices.length) throw new HttpException('보기를 다시 골라 주세요.', HttpStatus.BAD_REQUEST);
    await this.repo.vote(pickId, voterId, choice);
    return this.current(voterId);
  }

  async unvote(pickId: string, voterId: string) {
    if (!(await this.repo.isCurrent(pickId))) throw new NotFoundException('이번 주 질문이 아닙니다. 새로고침해 주세요.');
    await this.repo.unvote(pickId, voterId);
    return this.current(voterId);
  }

  // ---- 관리실 ----

  async adminList() {
    const [picks, cases] = await Promise.all([this.repo.recent(), this.repo.publishedCases()]);
    const counts = await this.repo.counts(picks.map((p) => p.id));
    return {
      cases,
      picks: picks.map((p) => ({ ...base(p), ...tally(p, counts) })),
    };
  }

  async save(input: WeeklyPickInput) {
    const found = await this.repo.findPublishedCaseId(input.caseSlug);
    if (!found) throw new NotFoundException('공개된 사건 중에서 골라 주세요.');
    const { resetVotes } = await this.repo.upsert({ ...input, caseId: found.id });
    return { ok: true, resetVotes };
  }

  async remove(weekStart: string) {
    await this.repo.remove(weekStart);
    return { ok: true };
  }
}
