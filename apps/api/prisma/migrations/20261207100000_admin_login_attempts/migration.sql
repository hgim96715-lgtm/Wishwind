-- 관리실 로그인 시도 기록 (IP 원문 없이 날마다 바뀌지 않는 짧은 해시, 국가, 기기 종류만)
CREATE TABLE "admin_login_attempts" (
    "id" UUID NOT NULL,
    "result" VARCHAR(10) NOT NULL,
    "source" VARCHAR(12) NOT NULL,
    "country" VARCHAR(2),
    "device" VARCHAR(8),
    "os" VARCHAR(10),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "admin_login_attempts_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "admin_login_attempts_created_at_idx" ON "admin_login_attempts"("created_at");
