import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { GrowthWorkspaceInput, GrowthWorkspaceData } from './dto/growth.dto.js';

export type GrowthWorkspaceRow = {
  data: GrowthWorkspaceData;
  revision: number;
  updated_at: Date;
};

@Injectable()
export class GrowthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async find(): Promise<GrowthWorkspaceRow | null> {
    const rows = await this.prisma.$queryRaw<GrowthWorkspaceRow[]>`
      SELECT data, revision, updated_at FROM growth_workspace WHERE id = 1`;
    return rows[0] ?? null;
  }

  async save(input: GrowthWorkspaceInput): Promise<GrowthWorkspaceRow | null> {
    const data = JSON.stringify(input.data);
    // 버전 비교와 쓰기를 한 쿼리로 처리해 다른 화면의 변경을 덮어쓰지 않음.
    const rows = input.revision === 0
      ? await this.prisma.$queryRaw<GrowthWorkspaceRow[]>`
          INSERT INTO growth_workspace (id, data, revision, updated_at)
          VALUES (1, ${data}::jsonb, 1, now())
          ON CONFLICT (id) DO UPDATE
          SET data = EXCLUDED.data, revision = growth_workspace.revision + 1, updated_at = now()
          WHERE growth_workspace.revision = 0
          RETURNING data, revision, updated_at`
      : await this.prisma.$queryRaw<GrowthWorkspaceRow[]>`
          UPDATE growth_workspace
          SET data = ${data}::jsonb, revision = revision + 1, updated_at = now()
          WHERE id = 1 AND revision = ${input.revision}
          RETURNING data, revision, updated_at`;
    return rows[0] ?? null;
  }
}
