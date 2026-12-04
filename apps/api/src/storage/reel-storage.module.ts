import { Module } from '@nestjs/common';
import { ReelStorageService } from './reel-storage.service.js';

@Module({ providers: [ReelStorageService], exports: [ReelStorageService] })
export class ReelStorageModule {}
