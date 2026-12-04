import { Injectable, NotFoundException } from '@nestjs/common';
import type { ListCasesQuery } from './dto/cases.dto.js';
import { CasesRepository } from './cases.repository.js';
import { toCaseDetail, toCaseListItem, toCasePage } from './cases.mapper.js';
import { draftsVisible } from './draft-preview.js';
import { photoCountries } from './public-suspect.js';
import { ReelStorageService } from '../storage/reel-storage.service.js';

@Injectable()
export class CasesService {
  constructor(private readonly repo: CasesRepository, private readonly reelStorage: ReelStorageService) {}

  async list(query: ListCasesQuery) {
    const preview = draftsVisible();
    const rows = await this.repo.findPage(query, preview);
    return toCasePage(rows, query.take, preview);
  }

  async filePicks() {
    const preview = draftsVisible();
    const rows = await this.repo.findFilePicks(preview);
    return { items: rows.map((row) => toCaseListItem(row, preview)) };
  }

  async homeFeatured() {
    const preview = draftsVisible();
    const rows = await this.repo.findHomeFeatured(preview);
    return { items: rows.map((row) => toCaseListItem(row, preview)) };
  }

  /** 인스타 릴스에서 최근 다룬 사건: 릴스를 보고 프로필 링크로 들어온 사람이 홈에서 바로 찾도록 */
  async reelCases(all = false) {
    const preview = draftsVisible();
    const rows = await this.repo.findReelCases(preview, all ? null : 6);
    return { items: rows.map(({ thumbnailPostId, thumbnailUpdatedAt, ...row }) => ({
      ...toCaseListItem(row, preview),
      thumbnailUrl: thumbnailPostId && thumbnailUpdatedAt
        ? `/api/reel-images/${thumbnailPostId}?v=${thumbnailUpdatedAt.getTime()}` : null,
    })) };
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
  async mediaCases() {
    const preview = draftsVisible();
    const row = await this.repo.findTodayMediaCase(preview);
    return { items: row ? [{ ...toCaseListItem(row, preview), media: row.relatedContents }] : [] };
  }

  /** 사건이 바꾼 것(법·기념일·제도) 모아 보기 */
  async changes() {
    const rows = await this.repo.findChanges(draftsVisible());
    return { items: rows };
  }

  async findBySlug(slug: string) {
    const preview = draftsVisible();
    const found = await this.repo.findVisibleBySlug(slug, preview);
    if (!found) throw new NotFoundException(`사건을 찾을 수 없습니다: ${slug}`);
    return toCaseDetail(found, preview, {
      countries: photoCountries(process.env.SUSPECT_PHOTO_COUNTRIES),
      baseUrl: process.env.SUSPECT_PHOTO_BASE_URL,
    });
  }
}
