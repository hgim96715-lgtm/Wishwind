import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Disk } from '@nestjs/storage';
import type { Env } from '../config/env.js';

/** Private R2 storage; access and image validation belong to the caller. */
@Injectable()
export class MissingPhotoStorageService {
  private readonly disk: S3Disk | undefined;

  constructor(config: ConfigService<Env, true>) {
    const account = config.get('R2_ACCOUNT_ID', { infer: true });
    const bucket = config.get('R2_BUCKET', { infer: true });
    const accessKeyId = config.get('R2_ACCESS_KEY_ID', { infer: true });
    const secretAccessKey = config.get('R2_SECRET_ACCESS_KEY', { infer: true });
    if (account && bucket && accessKeyId && secretAccessKey) {
      this.disk = new S3Disk({
        bucket,
        endpoint: `https://${account}.r2.cloudflarestorage.com`,
        region: 'auto',
        credentials: { accessKeyId, secretAccessKey },
      });
    }
  }

  getDisk(): S3Disk {
    if (!this.disk) throw new ServiceUnavailableException('사진 저장소가 설정되지 않았습니다.');
    return this.disk;
  }
}
