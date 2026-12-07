import { ConflictException, Injectable } from '@nestjs/common';
import type { GrowthWorkspaceInput } from './dto/growth.dto.js';
import { toGrowthWorkspace } from './growth.mapper.js';
import { GrowthRepository } from './growth.repository.js';

@Injectable()
export class GrowthService {
  constructor(private readonly repository: GrowthRepository) {}

  async get() {
    return toGrowthWorkspace(await this.repository.find());
  }

  async save(input: GrowthWorkspaceInput) {
    const row = await this.repository.save(input);
    if (!row) throw new ConflictException('다른 화면에서 기록이 변경됐습니다. 새로고침 후 다시 확인해 주세요.');
    return toGrowthWorkspace(row);
  }
}
