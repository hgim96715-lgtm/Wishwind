-- 카드뉴스 글 번역(영어 등): 칸마다 원문 해시와 번역을 함께 저장
CREATE TABLE "card_story_translations" (
    "id" UUID NOT NULL,
    "story_id" UUID NOT NULL,
    "locale" VARCHAR(5) NOT NULL,
    "content" JSONB NOT NULL,
    "model" VARCHAR(60) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "card_story_translations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "card_story_translations_story_id_locale_key" ON "card_story_translations"("story_id", "locale");

ALTER TABLE "card_story_translations" ADD CONSTRAINT "card_story_translations_story_id_fkey" FOREIGN KEY ("story_id") REFERENCES "card_stories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
