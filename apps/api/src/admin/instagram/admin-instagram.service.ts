import { Injectable, NotFoundException } from '@nestjs/common';
import type { InstagramPostInput } from './admin-instagram.dto.js';
import { AdminInstagramRepository } from './admin-instagram.repository.js';

@Injectable()
export class AdminInstagramService {
  constructor(private readonly repo: AdminInstagramRepository) {}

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
    await this.repo.create(input);
    return { ok: true };
  }

  async update(id: string, input: InstagramPostInput) {
    await this.repo.update(id, input);
    return { ok: true };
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
