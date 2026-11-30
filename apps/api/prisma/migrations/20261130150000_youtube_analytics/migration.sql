CREATE TABLE "youtube_connection" (
  "id" INTEGER PRIMARY KEY DEFAULT 1 CHECK ("id" = 1),
  "refresh_token_encrypted" TEXT NOT NULL,
  "channel_id" TEXT NOT NULL,
  "snapshot" JSONB,
  "synced_at" TIMESTAMPTZ(3)
);
