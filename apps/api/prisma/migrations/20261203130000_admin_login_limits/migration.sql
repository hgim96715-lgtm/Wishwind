CREATE TABLE "admin_login_limits" (
  "key" TEXT PRIMARY KEY,
  "attempts" INTEGER NOT NULL,
  "expires_at" TIMESTAMPTZ NOT NULL
);
CREATE INDEX "admin_login_limits_expires_at_idx" ON "admin_login_limits" ("expires_at");
