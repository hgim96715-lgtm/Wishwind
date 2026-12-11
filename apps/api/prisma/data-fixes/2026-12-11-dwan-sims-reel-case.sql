-- 홈 '영상으로 다룬 사건'의 디완 심스 릴스에서 '사건 기록 펼쳐 보기'가 하준이법 사건으로 이어지던 문제.
-- 버튼 주소는 코드가 아니라 관리실 '인스타 성과' 릴스 기록의 사건 주소(case_slug)에서 옴.
-- 제목(인스타 캡션 첫 줄)에 디완 심스가 들어간 릴스 기록만 디완 심스 사건으로 바로잡음. 다른 릴스는 건드리지 않음.
-- 실행: pnpm --filter api exec prisma db execute --file prisma/data-fixes/2026-12-11-dwan-sims-reel-case.sql

-- 실행 전 확인용 (바뀔 행)
-- SELECT id, posted_on, title, case_slug FROM instagram_posts
--   WHERE kind = 'REEL' AND (title ILIKE '%디완%' OR title ILIKE '%dwan%' OR title ILIKE '%d''wan%');

UPDATE "instagram_posts"
   SET "case_slug" = 'dwan-sims-missing-wonderland-mall', "updated_at" = now()
 WHERE "kind" = 'REEL'
   AND ("title" ILIKE '%디완%' OR "title" ILIKE '%dwan%' OR "title" ILIKE '%d''wan%')
   AND "case_slug" IS DISTINCT FROM 'dwan-sims-missing-wonderland-mall'
   AND EXISTS (SELECT 1 FROM "cases" c WHERE c."slug" = 'dwan-sims-missing-wonderland-mall');
