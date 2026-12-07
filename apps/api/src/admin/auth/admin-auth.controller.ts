import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.js';
import { createHmac } from 'node:crypto';
import { issueToken, safeEqual } from './admin-auth.js';
import { AdminLoginLimitRepository } from './admin-login-limit.repository.js';
import { AdminLoginAttemptsRepository, type LoginResult } from './admin-login-attempts.repository.js';
import { deviceFromUserAgent } from '../../analytics/analytics.mapper.js';
import { ZodPipe } from '../../common/pipes/zod-validation.pipe.js';
import { loginSchema, type LoginInput } from './dto/admin-auth.dto.js';

@Controller('admin')
export class AdminAuthController {
  constructor(private readonly config: ConfigService<Env, true>, private readonly limits: AdminLoginLimitRepository, private readonly attempts: AdminLoginAttemptsRepository) {}

  /** Next 서버가 브라우저 IP를 x-admin-ip로 넘겨줌. 없으면 연결 IP 사용 */
  @Post('login')
  @HttpCode(200)
  async login(
    @Body(new ZodPipe(loginSchema)) input: LoginInput,
    @Headers('x-admin-ip') forwardedIp: string | undefined,
    @Headers('x-admin-ip-signature') signature: string | undefined,
    @Headers('x-admin-country') country?: string,
    @Headers('x-admin-ua') ua?: string,
  ) {
    const password = this.config.get('ADMIN_PASSWORD', { infer: true });
    const secret = this.config.get('ADMIN_SESSION_SECRET', { infer: true });
    if (!password || !secret) {
      throw new ServiceUnavailableException(
        '관리자 로그인이 설정되지 않았습니다. apps/api/.env에 ADMIN_PASSWORD와 ADMIN_SESSION_SECRET을 넣어 주세요.',
      );
    }
    const proxySecret = this.config.get('ADMIN_PROXY_SECRET', { infer: true });
    const validIp = forwardedIp && forwardedIp.length <= 100 && proxySecret && signature && safeEqual(signature, createHmac('sha256', proxySecret).update(forwardedIp).digest('hex'));
    const key = createHmac('sha256', secret).update(validIp ? forwardedIp : 'unverified-direct').digest('hex');
    // 같은 곳에서 반복했는지만 알아볼 수 있는 짧은 표시 (IP 원문은 남기지 않음)
    const { device, os } = deviceFromUserAgent(ua ?? '');
    const log = (result: LoginResult) => this.attempts.record({ result, source: key.slice(0, 8), country: country && /^[A-Z]{2}$/.test(country) ? country : null, device: ua ? device : null, os });
    if (!(await this.limits.reserve(key))) {
      await log('blocked');
      throw new HttpException(
        '로그인 시도가 너무 많습니다. 15분 뒤 다시 시도해 주세요.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (!safeEqual(input.password, password)) {
      await log('wrong');
      throw new UnauthorizedException('비밀번호가 맞지 않습니다.');
    }
    await this.limits.reset(key);
    await log('success');
    return issueToken(secret);
  }
}
