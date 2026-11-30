import { Body, Controller, Get, Injectable, Put, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AdminGuard } from '../auth/admin.guard.js';
import { ZodPipe } from '../../common/pipes/zod-validation.pipe.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const policySchema = z.object({ content: z.string().trim().min(1, '내용을 입력해 주세요.').max(30000, '내용은 30,000자 이하여야 합니다.') });
type PolicyInput = z.infer<typeof policySchema>;

@Injectable()
export class PrivacyPolicyService {
  constructor(private readonly prisma: PrismaService) {}
  async get() {
    const rows = await this.prisma.$queryRaw<{ content: string; updated_at: Date }[]>`SELECT content, updated_at FROM privacy_policy WHERE id = 1`;
    return { content: rows[0]?.content ?? null, updatedAt: rows[0]?.updated_at ?? null };
  }
  async update(input: PolicyInput) {
    await this.prisma.$executeRaw`INSERT INTO privacy_policy (id, content, updated_at) VALUES (1, ${input.content}, now()) ON CONFLICT (id) DO UPDATE SET content = EXCLUDED.content, updated_at = now()`;
    return this.get();
  }
}
@Controller('privacy-policy')
export class PrivacyPolicyController {
  constructor(private readonly policy: PrivacyPolicyService) {}
  @Get() get() { return this.policy.get(); }
}
@Controller('admin/privacy-policy')
@UseGuards(AdminGuard)
export class AdminPrivacyPolicyController {
  constructor(private readonly policy: PrivacyPolicyService) {}
  @Get() get() { return this.policy.get(); }
  @Put() update(@Body(new ZodPipe(policySchema)) input: PolicyInput) { return this.policy.update(input); }
}
