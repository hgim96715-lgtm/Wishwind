ALTER TABLE "card_stories" ADD COLUMN "related_case_slug" VARCHAR(200);
CREATE INDEX "card_stories_related_case_slug_idx" ON "card_stories" ("related_case_slug");
