-- 관리실(/admin) 화면을 연 기록은 방문자 분석에서 지움 (집계는 앞으로도 받지 않음)
DELETE FROM "page_views" WHERE "path" LIKE '/admin%' OR "path" LIKE '/en/admin%';
DELETE FROM "page_engagements" WHERE "path" LIKE '/admin%' OR "path" LIKE '/en/admin%';
