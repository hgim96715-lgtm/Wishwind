CREATE TABLE "card_stories" (
  "id" UUID PRIMARY KEY,
  "title" VARCHAR(200) NOT NULL,
  "summary" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "source_title" VARCHAR(200) NOT NULL,
  "source_url" TEXT NOT NULL,
  "checked_on" DATE NOT NULL,
  "slides" JSONB NOT NULL,
  "is_published" BOOLEAN NOT NULL DEFAULT false,
  "published_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX "card_stories_public_idx" ON "card_stories" ("is_published", "published_at" DESC);
