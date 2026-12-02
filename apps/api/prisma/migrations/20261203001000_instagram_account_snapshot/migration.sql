CREATE TABLE "instagram_account_snapshot" (
  "id" INTEGER PRIMARY KEY DEFAULT 1 CHECK ("id" = 1),
  "followers" INTEGER NOT NULL,
  "previous_followers" INTEGER,
  "previous_at" TIMESTAMPTZ(3),
  "synced_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "instagram_follower_history" ("day" DATE PRIMARY KEY, "followers" INTEGER NOT NULL, "synced_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
