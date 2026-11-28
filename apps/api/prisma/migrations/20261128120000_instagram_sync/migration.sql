ALTER TABLE "instagram_posts" ADD COLUMN "instagram_media_id" VARCHAR(64);
CREATE UNIQUE INDEX "instagram_posts_instagram_media_id_key" ON "instagram_posts"("instagram_media_id");
