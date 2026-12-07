import { z } from 'zod';

/** .env에서 값을 비워 둔 키("KEY=")는 없는 것으로 봄 */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

export const envSchema = z
  .object({
    NODE_ENV: optional(z.enum(['development', 'test', 'production'])),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),

    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    DIRECT_URL: optional(z.url({ protocol: /^postgres(ql)?$/ })),

    ANTHROPIC_API_KEY: optional(z.string().min(1)),
    SUSPECT_PHOTO_COUNTRIES: optional(z.string()),
    SUSPECT_PHOTO_BASE_URL: optional(z.string()),
    SHOW_DRAFTS: z.stringbool().default(false),

    MISSING_SYNC_ENABLED: z.stringbool().default(true),
    MISSING_SYNC_INTERVAL_HOURS: z.coerce.number().min(1).max(168).default(6),
    /** 공공데이터포털 인증키. 경찰청 5대 범죄 발생건수(브리핑룸 통계)에 씀. 없으면 그 통계만 빠짐 */
    DATA_GO_KR_KEY: optional(z.string().min(1)),
    SAFE182_ESNTL_ID: optional(z.string().min(1)),
    SAFE182_AUTH_KEY: optional(z.string().min(1)),
    R2_ACCOUNT_ID: optional(z.string().regex(/^[a-f0-9]{32}$/)),
    R2_BUCKET: optional(z.string().min(3)),
    R2_REEL_BUCKET: optional(z.string().min(3)),
    R2_ACCESS_KEY_ID: optional(z.string().min(1)),
    R2_SECRET_ACCESS_KEY: optional(z.string().min(1)),

    NEWS_SYNC_ENABLED: z.stringbool().default(true),
    /** 공개 사건 본문을 Claude로 영어 번역해 저장 (ANTHROPIC_API_KEY 필요). 15분마다 영상 사건부터 */
    CASE_TRANSLATION_ENABLED: z.stringbool().default(true),
    /** 사건 소리로 듣기: Google Cloud Text-to-Speech API 키. 비우면 음성을 만들지 않음 (R2_BUCKET 필요) */
    GOOGLE_TTS_API_KEY: optional(z.string().min(1)),
    /** 한국어 목소리 (Chirp 3: HD) */
    GOOGLE_TTS_VOICE_KO: z.string().default('ko-KR-Chirp3-HD-Aoede'),
    /** 예약 작업이 새 사건 파일을 넣는 폴더. API가 10분마다 비공개 초안으로 가져옴 */
    CASE_INBOX_DIR: z.string().default('prisma/imports/inbox'),
    /** '사건 파일 올리기' API 키. 비우면 그 기능은 꺼짐 (배포 서버에서 새벽 수집을 받을 때 씀) */
    CASE_IMPORT_TOKEN: optional(z.string().min(32, '32자 이상이어야 합니다')),
    NEWS_QUERIES: optional(z.string()),
    NEWS_FOREIGN_ENABLED: z.stringbool().default(true),
    /** 새 기사를 Claude가 분류해 바로 공개함 (ANTHROPIC_API_KEY 필요, 없으면 예전처럼 관리자 확인) */
    NEWS_AUTO_PUBLISH: z.stringbool().default(true),
    /** 새 뉴스로 '수사 중' 사건 초안까지 만들지. 기본 꺼짐 (뉴스는 브리핑룸에만, 사건방은 직접 고른 사건만) */
    NEWS_DRAFT_CASES: z.stringbool().default(false),
    PAPAGO_CLIENT_ID: optional(z.string().min(1)),
    PAPAGO_CLIENT_SECRET: optional(z.string().min(1)),

    ADMIN_PASSWORD: optional(z.string().min(12, '12자 이상이어야 합니다')),
    ADMIN_SESSION_SECRET: optional(z.string().min(32, '32자 이상이어야 합니다')),
    ADMIN_PROXY_SECRET: optional(z.string().min(32, '32자 이상이어야 합니다')),
    YOUTUBE_CLIENT_ID: optional(z.string().min(1)),
    YOUTUBE_CLIENT_SECRET: optional(z.string().min(1)),
    YOUTUBE_REDIRECT_URI: optional(z.url()),
    INSTAGRAM_ACCESS_TOKEN: optional(z.string().min(1)),
    INSTAGRAM_API_MODE: z.enum(['instagram', 'unified']).default('instagram'),
    INSTAGRAM_ACCOUNT_USERNAME: z.string().min(1).default('wishwind.official'),
    INSTAGRAM_SYNC_ENABLED: z.stringbool().default(false),
    INSTAGRAM_SYNC_INTERVAL_HOURS: z.coerce.number().min(1).max(168).default(6),

    /** 선택 로그인(네이버·구글). 세션 서명 키와 공급자 키가 있어야 해당 버튼이 켜짐 */
    USER_SESSION_SECRET: optional(z.string().min(32, '32자 이상이어야 합니다')),
    NAVER_CLIENT_ID: optional(z.string().min(1)),
    NAVER_CLIENT_SECRET: optional(z.string().min(1)),
    GOOGLE_CLIENT_ID: optional(z.string().min(1)),
    GOOGLE_CLIENT_SECRET: optional(z.string().min(1)),
    /** Apple 웹 로그인용 서비스 및 서명 키 설정 */
    APPLE_CLIENT_ID: optional(z.string().min(1)),
    APPLE_TEAM_ID: optional(z.string().min(1)),
    APPLE_KEY_ID: optional(z.string().min(1)),
    APPLE_PRIVATE_KEY: optional(z.string().min(1)),
    /** 로그인 콜백을 허용할 웹 주소 (쉼표로 여러 개). 기본 http://localhost:3001 */
    WEB_ORIGINS: optional(z.string()),
  })
  .refine((e) => !!e.NAVER_CLIENT_ID === !!e.NAVER_CLIENT_SECRET, {
    path: ['NAVER_CLIENT_SECRET'],
    message: 'NAVER_CLIENT_ID와 NAVER_CLIENT_SECRET은 둘 다 넣거나 둘 다 비워야 합니다',
  })
  .refine((e) => !!e.GOOGLE_CLIENT_ID === !!e.GOOGLE_CLIENT_SECRET, {
    path: ['GOOGLE_CLIENT_SECRET'],
    message: 'GOOGLE_CLIENT_ID와 GOOGLE_CLIENT_SECRET은 둘 다 넣거나 둘 다 비워야 합니다',
  })
  .refine((e) => !!e.PAPAGO_CLIENT_ID === !!e.PAPAGO_CLIENT_SECRET, {
    path: ['PAPAGO_CLIENT_SECRET'],
    message: 'PAPAGO_CLIENT_ID와 PAPAGO_CLIENT_SECRET은 둘 다 넣거나 둘 다 비워야 합니다',
  })
  .refine((e) => !!e.ADMIN_PASSWORD === !!e.ADMIN_SESSION_SECRET, {
    path: ['ADMIN_SESSION_SECRET'],
    message: 'ADMIN_PASSWORD와 ADMIN_SESSION_SECRET은 둘 다 넣거나 둘 다 비워야 합니다',
  })
  .refine((e) => !!e.SAFE182_ESNTL_ID === !!e.SAFE182_AUTH_KEY, {
    path: ['SAFE182_AUTH_KEY'],
    message: 'SAFE182_ESNTL_ID와 SAFE182_AUTH_KEY는 둘 다 넣거나 둘 다 비워야 합니다',
  })
  .refine((e) => {
    const values = [e.R2_ACCOUNT_ID, e.R2_BUCKET, e.R2_ACCESS_KEY_ID, e.R2_SECRET_ACCESS_KEY];
    return values.every(Boolean) || values.every((value) => !value);
  }, {
    path: ['R2_ACCOUNT_ID'],
    message: 'R2 설정은 계정 ID, 버킷, 액세스 키와 비밀 키를 모두 입력해야 합니다',
  });

export type Env = z.infer<typeof envSchema>;

/**
 * ConfigModule의 validate 훅: 앱이 뜨기 전에 한 번 검사하고, 틀리면 바로 종료.
 * 오류 메시지에는 키 이름과 이유만 넣고 값은 절대 넣지 않음 (로그로 비밀이 새지 않게)
 */
export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (result.success) return result.data;
  const lines = result.error.issues.map(
    (i) => `  - ${i.path.join('.') || '(전체)'}: ${i.message}`,
  );
  throw new Error(`환경변수 설정이 올바르지 않습니다 (.env 확인)\n${lines.join('\n')}`);
}
