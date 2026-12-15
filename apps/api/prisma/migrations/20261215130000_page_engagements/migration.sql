-- 페이지별 30초 이상 머묾·글 90% 스크롤 집계 (방문자 해시는 날마다 바뀜)
CREATE TYPE "PageEngagementKind" AS ENUM ('DWELL_30', 'SCROLL_90');

CREATE TABLE "page_engagements" (
    "id" UUID NOT NULL,
    "path" VARCHAR(300) NOT NULL,
    "kind" "PageEngagementKind" NOT NULL,
    "visitor_hash" VARCHAR(64) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "page_engagements_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "page_engagements_path_kind_visitor_hash_key" ON "page_engagements"("path", "kind", "visitor_hash");
CREATE INDEX "page_engagements_created_at_idx" ON "page_engagements"("created_at");
