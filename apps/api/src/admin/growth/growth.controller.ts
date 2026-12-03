import { Body, ConflictException, Controller, Get, Injectable, Put, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AdminGuard } from '../auth/admin.guard.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ZodPipe } from '../../common/pipes/zod-validation.pipe.js';

const schema = z.object({ data: z.object({ instagramGoal: z.string().max(500), youtubeGoal: z.string().max(500), siteGoal: z.string().max(500), experiment: z.string().max(5000), observation: z.string().max(5000), instagramMetric: z.enum(["reelViews", "followers"]).optional(), youtubeMetric: z.enum(["subscribers", "views30"]).optional(), siteMetric: z.enum(["visitors7", "views7"]).optional(), instagramTarget: z.string().regex(/^(?:[1-9]\d{0,8})?$/).optional(), youtubeTarget: z.string().regex(/^(?:[1-9]\d{0,8})?$/).optional(), siteTarget: z.string().regex(/^(?:[1-9]\d{0,8})?$/).optional(), instagramStartedOn: z.union([z.iso.date(), z.literal("")]).optional(), youtubeStartedOn: z.union([z.iso.date(), z.literal("")]).optional(), siteStartedOn: z.union([z.iso.date(), z.literal("")]).optional() }), revision: z.number().int().min(0) });
type Input = z.infer<typeof schema>;
type Row = { data: Input['data']; revision: number; updated_at: Date };
@Injectable()
export class GrowthService {
  constructor(private readonly prisma: PrismaService) {}
  async get() {
    const rows = await this.prisma.$queryRaw<Row[]>`SELECT data, revision, updated_at FROM growth_workspace WHERE id = 1`;
    return rows[0] ? { data: rows[0].data, revision: rows[0].revision, updatedAt: rows[0].updated_at } : { data: null, revision: 0, updatedAt: null };
  }
  async save(input: Input) {
    const data = JSON.stringify(input.data);
    const rows = await this.prisma.$queryRaw<Row[]>`INSERT INTO growth_workspace (id, data, revision, updated_at) SELECT 1, ${data}::jsonb, 1, now() WHERE ${input.revision} = 0 ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, revision = growth_workspace.revision + 1, updated_at = now() WHERE growth_workspace.revision = ${input.revision} RETURNING data, revision, updated_at`;
    if (input.revision > 0) {
      const updated = await this.prisma.$queryRaw<Row[]>`UPDATE growth_workspace SET data = ${data}::jsonb, revision = revision + 1, updated_at = now() WHERE id = 1 AND revision = ${input.revision} RETURNING data, revision, updated_at`;
      if (!updated.length) throw new ConflictException('다른 화면에서 기록이 변경됐습니다. 새로고침 후 다시 확인해 주세요.');
      return { data: updated[0].data, revision: updated[0].revision, updatedAt: updated[0].updated_at };
    }
    if (!rows.length) throw new ConflictException('다른 화면에서 기록이 변경됐습니다. 새로고침 후 다시 확인해 주세요.');
    return { data: rows[0].data, revision: rows[0].revision, updatedAt: rows[0].updated_at };
  }
}
@Controller('admin/growth-workspace')
@UseGuards(AdminGuard)
export class GrowthController {
  constructor(private readonly growth: GrowthService) {}
  @Get() get() { return this.growth.get(); }
  @Put() save(@Body(new ZodPipe(schema)) input: Input) { return this.growth.save(input); }
}
