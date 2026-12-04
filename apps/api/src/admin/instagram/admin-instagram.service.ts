import { Injectable, NotFoundException } from '@nestjs/common';
import type { InstagramPostInput } from './admin-instagram.dto.js';
import { AdminInstagramRepository } from './admin-instagram.repository.js';
import { ReelStorageService } from '../../storage/reel-storage.service.js';

@Injectable()
export class AdminInstagramService {
  constructor(private readonly repo: AdminInstagramRepository, private readonly reelStorage: ReelStorageService) {}

  async list() {
    const [posts, featured] = await Promise.all([this.repo.posts(), this.repo.featured()]);
    const images = await this.repo.images(posts.map((post) => post.id));
    const imageIds = new Set(images.map((image) => image.id));
    return {
      items: posts.map((post) => ({ ...post, hasThumbnail: imageIds.has(post.id), postedOn: post.postedOn.toISOString().slice(0, 10) })),
      featured,
    };
  }

  async create(input: InstagramPostInput) {
    const key = await this.uploadThumbnail(input.thumbnailData);
    try { await this.repo.create(input, key); }
    catch (error) { if (key) await this.reelStorage.delete(key).catch(() => undefined); throw error; }
    return { ok: true };
  }

  async update(id: string, input: InstagramPostInput) {
    const key = await this.uploadThumbnail(input.thumbnailData);
    try { await this.repo.update(id, input, key); }
    catch (error) { if (key) await this.reelStorage.delete(key).catch(() => undefined); throw error; }
    return { ok: true };
  }

  private uploadThumbnail(data: string | null | undefined) {
    if (data === undefined) return Promise.resolve(undefined);
    if (data === null) return Promise.resolve(null);
    return this.reelStorage.put(Buffer.from(data.slice('data:image/webp;base64,'.length), 'base64'));
  }

  async remove(id: string) {
    await this.repo.remove(id);
    return { ok: true };
  }

  async feature(slug: string, featured: boolean) {
    const found = await this.repo.findCase(slug);
    if (!found) throw new NotFoundException('사건을 찾을 수 없습니다.');
    await this.repo.setFeatured(found.id, featured);
    return { ok: true };
  }
}
