ALTER TABLE "weekly_picks"
  ADD COLUMN "question_en" VARCHAR(300),
  ADD COLUMN "choices_en" VARCHAR(160)[],
  ADD COLUMN "note_en" VARCHAR(400);
