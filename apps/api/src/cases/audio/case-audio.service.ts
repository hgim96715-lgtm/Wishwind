import { Injectable, Logger, NotFoundException, type OnApplicationBootstrap, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Disk } from '@nestjs/storage';
import type { Env } from '../../config/env.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CasesService } from '../cases.service.js';
import { listenHash, listenText, type ListenSource } from './case-audio.text.js';
import { GoogleTts } from './google-tts.js';

const FIRST_RUN_DELAY_MS = 3 * 60_000;
const INTERVAL_MS = 30 * 60_000;
/** 한 번에 만드는 사건 수. 처음 쌓인 사건은 여러 번에 나눠 만듦 */
const CASES_PER_RUN = 6;
const LOCALE = 'ko';
/** 실패한 사건은 하루 쉬었다 다시 (같은 사건에 계속 요금이 나가지 않게) */
const RETRY_AFTER_MS = 24 * 60 * 60_000;

/**
 * 사건 소리로 듣기. 공개 사건 글을 Google TTS로 한 번만 MP3로 만들어 R2에 저장하고, 모두가 그 파일을 들음.
 * 글이 바뀌면 hash가 달라져 다음 작업 때 다시 만듦. GOOGLE_TTS_API_KEY나 R2 설정이 없으면 쉼
 */
@Injectable()
export class CaseAudioService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(CaseAudioService.name);
  private readonly disk?: S3Disk;
  private timers: NodeJS.Timeout[] = [];
  private running = false;
  private readonly retryAfter = new Map<string, number>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly cases: CasesService,
    private readonly tts: GoogleTts,
    config: ConfigService<Env, true>,
  ) {
    const account = config.get('R2_ACCOUNT_ID', { infer: true });
    const bucket = config.get('R2_BUCKET', { infer: true });
    const accessKeyId = config.get('R2_ACCESS_KEY_ID', { infer: true });
    const secretAccessKey = config.get('R2_SECRET_ACCESS_KEY', { infer: true });
    if (account && bucket && accessKeyId && secretAccessKey) {
      this.disk = new S3Disk({ bucket, endpoint: `https://${account}.r2.cloudflarestorage.com`, region: 'auto', credentials: { accessKeyId, secretAccessKey } });
    }
  }

  isConfigured() {
    return !!this.disk && this.tts.isConfigured();
  }

  onApplicationBootstrap() {
    if (!this.isConfigured()) return;
    const run = () => void this.runPending().catch((e: unknown) => this.logger.warn(`사건 음성 작업 실패: ${String(e)}`));
    this.timers.push(setTimeout(run, FIRST_RUN_DELAY_MS), setInterval(run, INTERVAL_MS));
    for (const t of this.timers) t.unref();
  }

  onApplicationShutdown() {
    for (const t of this.timers) clearTimeout(t);
  }

  /** 사건 상세에 붙일 음성 버전. 지금 글과 같은 hash로 만든 파일이 있을 때만 */
  async versionFor(caseId: string, detail: ListenSource) {
    const row = await this.prisma.caseAudio.findUnique({ where: { caseId_locale: { caseId, locale: LOCALE } }, select: { hash: true } }).catch(() => null);
    return row && row.hash === listenHash(listenText(detail)) ? row.hash : null;
  }

  async read(slug: string) {
    if (!this.disk) throw new NotFoundException('음성 저장소가 설정되지 않았습니다');
    const c = await this.prisma.case.findFirst({ where: { slug, isPublished: true }, select: { audio: { where: { locale: LOCALE }, select: { key: true, hash: true } } } });
    const audio = c?.audio[0];
    if (!audio) throw new NotFoundException('이 사건의 음성이 아직 없습니다');
    return { hash: audio.hash, bytes: await this.disk.getBuffer(audio.key) };
  }

  /** 음성이 없거나 글이 바뀐 공개 사건. 영상(릴스)에서 다룬 사건 → 최근에 고친 사건 순 */
  private async queue() {
    const [cases, posts] = await Promise.all([
      this.prisma.case.findMany({ where: { isPublished: true }, orderBy: { updatedAt: 'desc' }, select: { id: true, slug: true, audio: { where: { locale: LOCALE }, select: { hash: true } } } }),
      this.prisma.instagramPost.findMany({ where: { caseSlug: { not: null } }, orderBy: [{ postedOn: 'desc' }, { id: 'desc' }], select: { caseSlug: true } }),
    ]);
    const reelRank = new Map([...new Set(posts.flatMap((p) => p.caseSlug ?? []))].map((slug, i) => [slug, i]));
    const rank = (slug: string) => reelRank.get(slug) ?? Number.MAX_SAFE_INTEGER;
    return cases
      .filter((c) => (this.retryAfter.get(c.id) ?? 0) <= Date.now())
      .sort((a, b) => rank(a.slug) - rank(b.slug) || Number(!!a.audio[0]) - Number(!!b.audio[0]));
  }

  async runPending(limit = CASES_PER_RUN) {
    if (this.running || !this.isConfigured()) return { made: 0 };
    this.running = true;
    let made = 0;
    try {
      for (const c of await this.queue()) {
        if (made >= limit) break;
        try {
          if (await this.ensure(c.id, c.slug, c.audio[0]?.hash)) made++;
        } catch (e) {
          this.retryAfter.set(c.id, Date.now() + RETRY_AFTER_MS);
          this.logger.warn(`사건 음성 만들기 실패 (${c.slug}): ${String(e)}`);
        }
      }
      if (made) this.logger.log(`사건 음성 ${made}건 만듦`);
      return { made };
    } finally {
      this.running = false;
    }
  }

  /** 공개 화면과 같은 글(가린 이름 반영)로 만듦. 이미 같은 글로 만든 파일이 있으면 건너뜀 */
  private async ensure(caseId: string, slug: string, currentHash?: string) {
    const detail = await this.cases.findBySlug(slug);
    const text = listenText(detail as ListenSource);
    const hash = listenHash(text);
    if (hash === currentHash || !text) return false;
    const bytes = await this.tts.synthesize(text, LOCALE);
    const key = `case-audio/${slug}-${LOCALE}-${hash}.mp3`;
    await this.disk!.put(key, bytes, { contentType: 'audio/mpeg' });
    const previous = await this.prisma.caseAudio.findUnique({ where: { caseId_locale: { caseId, locale: LOCALE } }, select: { key: true } });
    await this.prisma.caseAudio.upsert({
      where: { caseId_locale: { caseId, locale: LOCALE } },
      create: { caseId, locale: LOCALE, hash, key, chars: text.length },
      update: { hash, key, chars: text.length, updatedAt: new Date() },
    });
    if (previous && previous.key !== key) await this.disk!.delete(previous.key).catch(() => undefined);
    return true;
  }

  async status() {
    const [total, made, chars] = await Promise.all([
      this.prisma.case.count({ where: { isPublished: true } }),
      this.prisma.caseAudio.count({ where: { locale: LOCALE } }),
      this.prisma.caseAudio.aggregate({ where: { locale: LOCALE }, _sum: { chars: true } }),
    ]);
    return { configured: this.isConfigured(), total, made, chars: chars._sum.chars ?? 0 };
  }
}
