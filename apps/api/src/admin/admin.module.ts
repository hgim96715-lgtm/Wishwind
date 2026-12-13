import { InstagramAccountRepository } from './instagram/instagram-account.repository.js';
import { GrowthController } from './growth/growth.controller.js';
import { GrowthService } from './growth/growth.service.js';
import { GrowthRepository } from './growth/growth.repository.js';
import { Module } from '@nestjs/common';
import { AdminUsersController } from './users.controller.js';
import { AdminUsersRepository } from './users.repository.js';
import { AdminUsersService } from './users.service.js';
import { AdminMissingRepository } from './missing/admin-missing.repository.js';
import { AdminMissingService } from './missing/admin-missing.service.js';
import { AdminInstagramRepository } from './instagram/admin-instagram.repository.js';
import { AdminInstagramService } from './instagram/admin-instagram.service.js';
import { AdminMissingController } from './missing/admin-missing.controller.js';
import { AdminPrivacyPolicyController, PrivacyPolicyController, PrivacyPolicyService } from './privacy/privacy.controller.js';
import { YoutubeController, YoutubeService } from './youtube/youtube.js';
import { AdminAuthController } from './auth/admin-auth.controller.js';
import { AdminLoginLimitRepository } from './auth/admin-login-limit.repository.js';
import { AdminLoginAttemptsRepository } from './auth/admin-login-attempts.repository.js';
import { AdminLoginAttemptsController } from './auth/admin-login-attempts.controller.js';
import { AdminInstagramController } from './instagram/admin-instagram.controller.js';
import { InstagramSyncService } from './instagram/instagram-sync.service.js';
import { AdminCasesController } from './cases/admin-cases.controller.js';
import { AdminCasesRepository } from './cases/admin-cases.repository.js';
import { AdminCasesService } from './cases/admin-cases.service.js';
import { AdminModerationController } from './moderation/admin-moderation.controller.js';
import { AdminModerationRepository } from './moderation/admin-moderation.repository.js';
import { AdminModerationService } from './moderation/admin-moderation.service.js';
import { AdminOverviewController } from './overview/admin-overview.controller.js';
import { AdminOverviewRepository } from './overview/admin-overview.repository.js';
import { AdminOverviewService } from './overview/admin-overview.service.js';
import { AdminDatabaseController } from './database/admin-database.controller.js';
import { ReelStorageModule } from '../storage/reel-storage.module.js';

/**
 * 관리실 전용 기능: 로그인, 첫 화면 집계, 사건 검토·수정, 부적절한 글·참여 제한.
 * 브리핑·문의·분석·뉴스의 관리자 API는 각 모듈에 있고 AdminGuard만 가져다 씀
 */
@Module({
  imports: [ReelStorageModule],
  controllers: [AdminDatabaseController, AdminLoginAttemptsController, GrowthController, AdminUsersController, AdminMissingController, AdminAuthController, AdminOverviewController, AdminCasesController, AdminModerationController, AdminInstagramController, YoutubeController, PrivacyPolicyController, AdminPrivacyPolicyController],
  providers: [
    AdminLoginLimitRepository,
    AdminLoginAttemptsRepository,
    GrowthService,
    GrowthRepository,
    AdminUsersRepository,
    AdminUsersService,
    AdminMissingRepository,
    AdminMissingService,
    InstagramAccountRepository,
    AdminInstagramRepository,
    AdminInstagramService,
    PrivacyPolicyService,
    InstagramSyncService,
    YoutubeService,
    AdminOverviewRepository,
    AdminOverviewService,
    AdminCasesRepository,
    AdminCasesService,
    AdminModerationRepository,
    AdminModerationService,
  ],
})
export class AdminModule {}
