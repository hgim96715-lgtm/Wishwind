-- 사건 본문 번역(영어 등): 칸마다 원문 해시와 번역을 함께 저장
CREATE TABLE "case_translations" (
    "id" UUID NOT NULL,
    "case_id" UUID NOT NULL,
    "locale" VARCHAR(5) NOT NULL,
    "content" JSONB NOT NULL,
    "model" VARCHAR(60) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "case_translations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "case_translations_case_id_locale_key" ON "case_translations"("case_id", "locale");

ALTER TABLE "case_translations" ADD CONSTRAINT "case_translations_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
