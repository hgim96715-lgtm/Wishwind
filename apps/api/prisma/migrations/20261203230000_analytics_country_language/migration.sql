ALTER TABLE "page_views" ADD COLUMN "country" VARCHAR(2);

CREATE TABLE "language_switches" (
    "id" UUID NOT NULL,
    "visitor_hash" VARCHAR(64) NOT NULL,
    "language" VARCHAR(2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "language_switches_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "language_switches_created_at_idx" ON "language_switches"("created_at");
