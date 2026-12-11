import { Injectable, NotFoundException } from '@nestjs/common';
import type { ListCasesQuery } from './dto/cases.dto.js';
import { CasesRepository } from './cases.repository.js';
import { toCaseDetail, toCaseListItem, toCasePage } from './cases.mapper.js';
import { draftsVisible } from './draft-preview.js';
import { photoCountries } from './public-suspect.js';
import { ReelStorageService } from '../storage/reel-storage.service.js';
import { InstagramReelService } from './instagram-reel.service.js';
import { CaseTranslationsRepository } from '../translations/case-translations.repository.js';
import { translator, type TranslationLocale } from '../translations/case-translation.content.js';
import { overlayChange, overlayDetail, overlayListItem } from '../translations/case-translation.overlay.js';

@Injectable()
export class CasesService {
  constructor(
    private readonly repo: CasesRepository,
    private readonly reelStorage: ReelStorageService,
    private readonly translations: CaseTranslationsRepository,
    private readonly instagram: InstagramReelService,
  ) {}

  /** 영어 화면이면 저장된 번역을 목록 칸(제목·요약·장소)에 덧씌움. 번역이 없는 사건은 원문 그대로 */
  private async localizeList<T extends { id: string; title: string; summary: string; location: string | null }>(items: T[], locale: TranslationLocale | null) {
    if (!locale || items.length === 0) return items;
    const contents = await this.translations.findContents(items.map((i) => i.id), locale);
    return items.map((item) => overlayListItem(item, contents.get(item.id)));
  }

  async list(query: ListCasesQuery, locale: TranslationLocale | null = null) {
    const preview = draftsVisible();
    const rows = await this.repo.findPage(query, preview);
    const page = toCasePage(rows, query.take, preview);
    return { ...page, items: await this.localizeList(page.items, locale) };
  }

  async filePicks(locale: TranslationLocale | null = null) {
    const preview = draftsVisible();
    const rows = await this.repo.findFilePicks(preview);
    return { items: await this.localizeList(rows.map((row) => toCaseListItem(row, preview)), locale) };
  }

  async homeFeatured(locale: TranslationLocale | null = null) {
    const preview = draftsVisible();
    const rows = await this.repo.findHomeFeatured(preview);
    return { items: await this.localizeList(rows.map((row) => toCaseListItem(row, preview)), locale) };
  }

  /** 인스타 릴스에서 최근 다룬 사건: 릴스를 보고 프로필 링크로 들어온 사람이 홈에서 바로 찾도록 */
  async reelCases(all = false, locale: TranslationLocale | null = null) {
    const preview = draftsVisible();
    const rows = await this.repo.findReelCases(preview, all ? null : 6);
    // 카드의 ▶ 버튼: 인스타 게시물과 이어진 릴스면 재생 주소와 인스타 링크를 붙임 (못 읽으면 null → 사건 기록만)
    const links = await this.instagram.links(rows.flatMap((row) => row.reelMediaId ?? []));
    return { items: await this.localizeList(rows.map(({ thumbnailPostId, thumbnailUpdatedAt, reelMediaId, ...row }) => {
      const link = reelMediaId ? links.get(reelMediaId) : undefined;
      return {
        ...toCaseListItem(row, preview),
        thumbnailUrl: thumbnailPostId && thumbnailUpdatedAt
          ? `/api/reel-images/${thumbnailPostId}?v=${thumbnailUpdatedAt.getTime()}` : null,
        reelVideoUrl: link?.videoUrl ?? null,
        reelPosterUrl: link?.thumbnailUrl ?? null,
        reelPermalink: link?.permalink ?? null,
      };
    }), locale) };
  }

  async reelThumbnail(id: string) {
    const image = await this.repo.findReelThumbnail(id);
    if (!image) throw new NotFoundException('이미지를 찾을 수 없습니다.');
    if (typeof image === 'string') return Buffer.from(image.slice('data:image/webp;base64,'.length), 'base64');
    try { return await this.reelStorage.read(image.key); }
    catch (error) {
      if (image.fallback) return Buffer.from(image.fallback.slice('data:image/webp;base64,'.length), 'base64');
      throw error;
    }
  }

  /** 다큐·방송·영화로 다뤄진 사건 중 오늘의 한 건 (없으면 빈 목록) */
  async mediaCases(locale: TranslationLocale | null = null) {
    const preview = draftsVisible();
    const row = await this.repo.findTodayMediaCase(preview);
    return { items: row ? await this.localizeList([{ ...toCaseListItem(row, preview), media: row.relatedContents }], locale) : [] };
  }

  /** 사건이 바꾼 것(법·기념일·제도) 모아 보기 */
  async changes(locale: TranslationLocale | null = null) {
    const rows = await this.repo.findChanges(draftsVisible());
    if (!locale) return { items: rows };
    const contents = await this.translations.findContents([...new Set(rows.map((r) => r.caseId))], locale);
    return {
      items: rows.map((row) => {
        const content = contents.get(row.caseId);
        return { ...overlayChange(row, content), case: { ...row.case, title: translator(content)('case.title', row.case.title) } };
      }),
    };
  }

  async findBySlug(slug: string, locale: TranslationLocale | null = null) {
    const preview = draftsVisible();
    const found = await this.repo.findVisibleBySlug(slug, preview);
    if (!found) throw new NotFoundException(`사건을 찾을 수 없습니다: ${slug}`);
    const detail = toCaseDetail(found, preview, {
      countries: photoCountries(process.env.SUSPECT_PHOTO_COUNTRIES),
      baseUrl: process.env.SUSPECT_PHOTO_BASE_URL,
    });
    if (!locale) return detail;
    const contents = await this.translations.findContents([found.id], locale);
    return overlayDetail(detail, contents.get(found.id));
  }
}
