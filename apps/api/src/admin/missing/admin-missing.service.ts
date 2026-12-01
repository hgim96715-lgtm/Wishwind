import { Injectable } from '@nestjs/common';
import type { AdminMissingQuery } from './admin-missing.dto.js';
import { AdminMissingRepository } from './admin-missing.repository.js';

@Injectable()
export class AdminMissingService {
  constructor(private readonly repo: AdminMissingRepository) {}

  async list(query: AdminMissingQuery) {
    return { ...await this.repo.list(query), page: query.page };
  }

  async update(id: string, excluded: boolean) {
    await this.repo.setBriefingExcluded(id, excluded);
    return { ok: true };
  }
}
