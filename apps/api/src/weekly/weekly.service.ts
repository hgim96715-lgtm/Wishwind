import { HttpException, HttpStatus, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { translator as caseText } from '../translations/case-translation.content.js';
import { CaseTranslationsRepository } from '../translations/case-translations.repository.js';
import { CaseTranslator } from '../translations/case-translator.js';
import { assertNotBlocked } from '../common/voter/blocked-voter.js';
import type { WeeklyPickInput } from './dto/weekly.dto.js';
import { WeeklyRepository, type PickRow } from './weekly.repository.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const isoDay = (d: Date) => d.toISOString().slice(0, 10);

function tally(pick: PickRow, counts: { pickId: string; choice: number; n: number }[]) {
  const votes = pick.choices.map((_, i) => counts.find((c) => c.pickId === pick.id && c.choice === i)?.n ?? 0);
  return { votes, total: votes.reduce((a, b) => a + b, 0) };
}

function base(pick: PickRow, en = false) {
  const useEn = en && !!pick.questionEn && (pick.choicesEn?.length ?? 0) === pick.choices.length;
  return {
    id: pick.id,
    weekStart: isoDay(pick.weekStart),
    weekEnd: isoDay(new Date(pick.weekStart.getTime() + 6 * DAY_MS)),
    question: useEn ? pick.questionEn! : pick.question,
    choices: useEn ? pick.choicesEn! : pick.choices,
    note: useEn ? pick.noteEn : pick.note,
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
  private readonly logger = new Logger(WeeklyService.name);
  private readonly translating = new Map<string, Promise<PickRow>>();

  constructor(
    private readonly repo: WeeklyRepository,
    private readonly translator: CaseTranslator,
    private readonly translations: CaseTranslationsRepository,
  ) {}

  /** 질문·보기·한 줄을 영어로 옮겨 저장. 실패하면 그대로 (다음 영어 요청 때 다시 시도) */
  private english(pick: PickRow): Promise<PickRow> {
    if (pick.questionEn || !this.translator.isConfigured()) return Promise.resolve(pick);
    const running = this.translating.get(pick.id);
    if (running) return running;
    const job = (async () => {
      const entries: [string, string][] = [['q', pick.question], ...pick.choices.map((c, i): [string, string] => [`c${i}`, c])];
      if (pick.note) entries.push(['n', pick.note]);
      const out = await this.translator.translate({ title: pick.title, summary: pick.summary, country: pick.country }, entries);
      const choices = pick.choices.map((_, i) => out.get(`c${i}`));
      const question = out.get('q');
      if (!question || choices.some((c) => !c)) return pick;
      const en = { question, choices: choices as string[], note: pick.note ? (out.get('n') ?? null) : null };
      await this.repo.setEnglish(pick.id, en);
      return { ...pick, questionEn: en.question, choicesEn: en.choices, noteEn: en.note };
    })()
      .catch((error: unknown) => {
        this.logger.warn(`이번 주 질문 번역 실패: ${error instanceof Error ? error.message : String(error)}`);
        return pick;
      })
      .finally(() => this.translating.delete(pick.id));
    this.translating.set(pick.id, job);
    return job;
  }

  /**
   * 이번 주의 사건 파일. 고르기 전에는 다른 사람의 선택을 보여 주지 않아 휩쓸리지 않게 함.
   * 참여 인원(total)은 고르기 전에도 보여 줌 → "벌써 N명이 참여했다"가 참여 이유가 됨
   */
  async current(voterId: string | undefined, locale?: string) {
    const en = locale === 'en';
    let pick = await this.repo.current();
    if (!pick) return { pick: null };
    if (en) {
      pick = await this.english(pick);
      if (!pick.questionEn) return { pick: null };
    }
    const [counts, myChoice] = await Promise.all([
      this.repo.counts([pick.id]),
      voterId ? this.repo.myChoice(pick.id, voterId) : null,
    ]);
    const { votes, total } = tally(pick, counts);
    let view = { ...base(pick, en), total, myChoice, votes: myChoice === null ? null : votes };
    if (en) {
      const tr = await this.translations.findContent(pick.caseId, 'en');
      const t = caseText(tr?.content);
      view = { ...view, case: { ...view.case, title: t('case.title', view.case.title), summary: t('case.summary', view.case.summary) } };
    }
    return { pick: view };
  }

  async vote(pickId: string, voterId: string, choice: number, locale?: string) {
    if (!(await this.repo.isCurrent(pickId))) throw new NotFoundException('이번 주 질문이 아닙니다. 새로고침해 주세요.');
    await assertNotBlocked(this.repo.prisma, voterId);
    const pick = await this.repo.current();
    if (!pick || choice >= pick.choices.length) throw new HttpException('보기를 다시 골라 주세요.', HttpStatus.BAD_REQUEST);
    await this.repo.vote(pickId, voterId, choice);
    return this.current(voterId, locale);
  }

  async unvote(pickId: string, voterId: string, locale?: string) {
    if (!(await this.repo.isCurrent(pickId))) throw new NotFoundException('이번 주 질문이 아닙니다. 새로고침해 주세요.');
    await this.repo.unvote(pickId, voterId);
    return this.current(voterId, locale);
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
    const saved = (await this.repo.recent()).find((p) => base(p).weekStart === input.weekStart);
    if (saved) await this.english(saved);
    return { ok: true, resetVotes };
  }

  async remove(weekStart: string) {
    await this.repo.remove(weekStart);
    return { ok: true };
  }
}
