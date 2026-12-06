import { Injectable, Logger, type OnApplicationBootstrap, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { mergeContent, sourceEntries, staleKeys, storySourceEntries, type TranslationLocale } from './case-translation.content.js';
import { CASE_TRANSLATION_MODEL, CaseTranslator } from './case-translator.js';
import { CaseTranslationsRepository, type TranslatableRow } from './case-translations.repository.js';

const FIRST_RUN_DELAY_MS = 2 * 60_000;
const INTERVAL_MS = 15 * 60_000;
/** 한 번 돌 때 옮기는 사건 수. 처음 쌓인 사건은 여러 번에 나눠 옮김 */
const CASES_PER_RUN = 8;
const LOCALE: TranslationLocale = 'en';
/** 다 못 옮긴 사건은 하루 동안 자동 작업에서 뺌. 같은 사건이 15분마다 앞자리를 차지하며 돈만 쓰는 일을 막음 */
const RETRY_AFTER_MS = 24 * 60 * 60_000;

export interface CaseTranslationStatus {
  total: number;
  translated: number;
  updatedAt: Date | null;
}

/**
 * 공개 사건 본문을 영어로 옮겨 저장함. 15분마다 번역이 없거나 원문이 바뀐 칸이 있는 사건을 찾아
 * 영상(릴스)에서 다룬 사건부터 옮김. ANTHROPIC_API_KEY가 없거나 CASE_TRANSLATION_ENABLED=false면 쉼
 */
@Injectable()
export class CaseTranslationSyncService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(CaseTranslationSyncService.name);
  private timers: NodeJS.Timeout[] = [];
  private running = false;
  /** 사건 id → 다시 시도할 수 있는 시각 (서버를 다시 켜면 비워짐) */
  private readonly retryAfter = new Map<string, number>();

  constructor(
    private readonly repo: CaseTranslationsRepository,
    private readonly translator: CaseTranslator,
    private readonly config: ConfigService<Env, true>,
  ) {}

  onApplicationBootstrap() {
    if (!this.config.get('CASE_TRANSLATION_ENABLED', { infer: true }) || !this.translator.isConfigured()) return;
    const run = () => void this.runPending().catch((e: unknown) => this.logger.warn(`사건 번역 작업 실패: ${String(e)}`));
    this.timers.push(setTimeout(run, FIRST_RUN_DELAY_MS), setInterval(run, INTERVAL_MS));
    for (const t of this.timers) t.unref();
  }

  onApplicationShutdown() {
    for (const t of this.timers) clearTimeout(t);
  }

  isConfigured() {
    return this.translator.isConfigured();
  }

  /** 옮길 칸이 남은 사건을 영상 사건 먼저, 그다음 최근에 고친 사건 순으로 */
  async pendingQueue(): Promise<{ row: TranslatableRow; stale: number }[]> {
    const [rows, reelSlugs, withChanges] = await Promise.all([this.repo.findPublishedTranslatable(), this.repo.reelSlugs(), this.repo.caseIdsWithChanges()]);
    const contents = await this.repo.findContents(rows.map((r) => r.id), LOCALE);
    const reelRank = new Map(reelSlugs.map((slug, i) => [slug, i]));
    // 영상 사건(최근 순) → 기념일이 딸린 사건 → 법·제도가 딸린 사건(홈·/changes에 쓰임) → 나머지(최근 고친 순)
    const rank = (row: TranslatableRow) =>
      reelRank.get(row.slug) ?? (withChanges.get(row.id) === true ? 100_000 : withChanges.has(row.id) ? 150_000 : 200_000);
    return rows
      .map((row, order) => ({ row, order, stale: staleKeys(sourceEntries(row), contents.get(row.id)).length }))
      .filter((x) => x.stale > 0 && (this.retryAfter.get(x.row.id) ?? 0) <= Date.now())
      .sort((a, b) => rank(a.row) - rank(b.row) || a.order - b.order)
      .map(({ row, stale }) => ({ row, stale }));
  }

  /** 정해진 수만큼 옮김. 겹쳐 돌지 않게 막음 */
  async runPending(limit = CASES_PER_RUN) {
    if (this.running || !this.translator.isConfigured()) return { translatedCases: 0, remainingCases: null as number | null };
    this.running = true;
    try {
      // 카드뉴스는 몇 건 안 되고 홈에 바로 걸리므로 사건보다 먼저 옮김
      await this.translatePendingStories();
      const queue = await this.pendingQueue();
      let done = 0;
      for (const { row } of queue.slice(0, limit)) {
        const result = await this.translateRow(row);
        if (result.remaining === 0) done += 1;
      }
      if (queue.length > 0) this.logger.log(`사건 번역: ${done}/${Math.min(limit, queue.length)}건 완료, 남은 사건 ${queue.length - done}건`);
      return { translatedCases: done, remainingCases: queue.length - done };
    } finally {
      this.running = false;
    }
  }

  /** 번역이 없거나 글이 바뀐 공개 카드뉴스를 옮김 */
  async translatePendingStories() {
    const stories = await this.repo.findPublishedStories();
    const contents = await this.repo.findStoryContents(stories.map((s) => s.id), LOCALE);
    for (const story of stories) {
      if ((this.retryAfter.get(story.id) ?? 0) > Date.now()) continue;
      const source = storySourceEntries(story);
      const previous = contents.get(story.id) ?? null;
      const keys = staleKeys(source, previous);
      if (keys.length === 0) continue;
      const translated = await this.translator.translate(
        { title: story.title, summary: story.summary, country: 'KR' },
        keys.map((k) => [k, source.get(k)!]),
      );
      const content = mergeContent(source, previous, translated);
      if (translated.size > 0) await this.repo.saveStory(story.id, LOCALE, content, CASE_TRANSLATION_MODEL);
      if (staleKeys(source, translated.size > 0 ? content : previous).length > 0) this.retryAfter.set(story.id, Date.now() + RETRY_AFTER_MS);
    }
  }

  /** 사건 하나를 옮김. force면 이미 옮긴 칸도 다시 옮김 */
  async translateCase(caseId: string, force = false) {
    const row = await this.repo.findTranslatable(caseId);
    if (!row) return null;
    return this.translateRow(row, force);
  }

  async status(caseId: string): Promise<CaseTranslationStatus | null> {
    const row = await this.repo.findTranslatable(caseId);
    if (!row) return null;
    const source = sourceEntries(row);
    const saved = await this.repo.findContent(caseId, LOCALE);
    return { total: source.size, translated: source.size - staleKeys(source, saved?.content).length, updatedAt: saved?.updatedAt ?? null };
  }

  private async translateRow(row: TranslatableRow, force = false) {
    const source = sourceEntries(row);
    const previous = (await this.repo.findContent(row.id, LOCALE))?.content ?? null;
    const keys = force ? [...source.keys()] : staleKeys(source, previous);
    if (keys.length === 0) return { total: source.size, remaining: 0 };
    const translated = await this.translator.translate(
      { title: row.title, summary: row.summary, country: row.country },
      keys.map((k) => [k, source.get(k)!]),
    );
    const content = mergeContent(source, force ? null : previous, translated);
    // 이번에 하나도 못 옮겼으면 덮어쓰지 않음 (force로 기존 번역을 날리지 않게)
    if (translated.size > 0) await this.repo.save(row.id, LOCALE, content, CASE_TRANSLATION_MODEL);
    const remaining = staleKeys(source, translated.size > 0 ? content : previous).length;
    if (remaining > 0) this.retryAfter.set(row.id, Date.now() + RETRY_AFTER_MS);
    else this.retryAfter.delete(row.id);
    return { total: source.size, remaining };
  }
}
