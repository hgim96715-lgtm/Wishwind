import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Disk } from '@nestjs/storage';
import { randomUUID } from 'node:crypto';
import type { Env } from '../config/env.js';

@Injectable()
export class ReelStorageService {
  private readonly disk?: S3Disk;

  constructor(config: ConfigService<Env, true>) {
    const account = config.get('R2_ACCOUNT_ID', { infer: true });
    const bucket = config.get('R2_REEL_BUCKET', { infer: true });
    const accessKeyId = config.get('R2_ACCESS_KEY_ID', { infer: true });
    const secretAccessKey = config.get('R2_SECRET_ACCESS_KEY', { infer: true });
    if (account && bucket && accessKeyId && secretAccessKey) {
      this.disk = new S3Disk({ bucket, endpoint: `https://${account}.r2.cloudflarestorage.com`, region: 'auto', credentials: { accessKeyId, secretAccessKey } });
    }
  }

  private getDisk() {
    if (!this.disk) throw new ServiceUnavailableException('영상 이미지 저장소가 설정되지 않았습니다.');
    return this.disk;
  }

  async put(bytes: Buffer) {
    const key = `reels/${randomUUID()}.webp`;
    await this.getDisk().put(key, bytes, { contentType: 'image/webp' });
    return key;
  }

  read(key: string) { return this.getDisk().getBuffer(key); }
  delete(key: string) { return this.getDisk().delete(key); }
}
