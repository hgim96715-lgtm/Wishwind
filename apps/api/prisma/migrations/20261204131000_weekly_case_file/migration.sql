-- 이번 주의 사건 파일: 주마다 사건 하나 + 질문 하나에 참여를 모음
CREATE TABLE "weekly_picks" (
    "id" UUID NOT NULL,
    "week_start" DATE NOT NULL,
    "case_id" UUID NOT NULL,
    "question" VARCHAR(200) NOT NULL,
    "choices" VARCHAR(80)[],
    "note" VARCHAR(300),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "weekly_picks_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "weekly_votes" (
    "id" UUID NOT NULL,
    "pick_id" UUID NOT NULL,
    "voter_id" UUID NOT NULL,
    "choice" SMALLINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "weekly_votes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "weekly_picks_week_start_key" ON "weekly_picks"("week_start");
CREATE INDEX "weekly_picks_case_id_idx" ON "weekly_picks"("case_id");
CREATE UNIQUE INDEX "weekly_votes_pick_id_voter_id_key" ON "weekly_votes"("pick_id", "voter_id");
CREATE INDEX "weekly_votes_pick_id_choice_idx" ON "weekly_votes"("pick_id", "choice");

ALTER TABLE "weekly_picks" ADD CONSTRAINT "weekly_picks_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "weekly_votes" ADD CONSTRAINT "weekly_votes_pick_id_fkey" FOREIGN KEY ("pick_id") REFERENCES "weekly_picks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
