import { Injectable } from '@nestjs/common';
import { AdminUsersRepository } from './users.repository.js';

@Injectable()
export class AdminUsersService {
  constructor(private readonly repo: AdminUsersRepository) {}

  async list(page: number) {
    return { ...await this.repo.list(page), page };
  }
}
