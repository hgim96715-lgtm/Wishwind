-- 방문 기록에 브라우저 언어(앞 2~3글자)와 기기 종류·운영체제를 남김 (원문 접속 정보는 저장하지 않음)
ALTER TABLE "page_views" ADD COLUMN "lang" VARCHAR(3);
ALTER TABLE "page_views" ADD COLUMN "device" VARCHAR(8);
ALTER TABLE "page_views" ADD COLUMN "os" VARCHAR(10);
