-- 봉대산 불다람쥐 사건: 출소일은 월까지만, 축구장 수는 327개가 넘는으로 바로잡음
BEGIN;

UPDATE cases
SET overview = replace(replace(overview,
      '2021년 3월 23일 형기를', '2021년 3월 형기를'),
      '축구장 327개 면적에 해당하는 234헥타르', '축구장 327개가 넘는 234헥타르')
WHERE slug = 'bongdaesan-fire-squirrel-arson';

UPDATE timeline_events
SET occurred_at = occurred_at - interval '22 days',
    occurred_at_precision = 'MONTH'
WHERE case_id = (SELECT id FROM cases WHERE slug = 'bongdaesan-fire-squirrel-arson')
  AND title = '형기를 마치고 출소'
  AND (occurred_at AT TIME ZONE 'Asia/Seoul')::date = DATE '2021-03-23';

SELECT (overview LIKE '%2021년 3월 형기를%' AND overview LIKE '%327개가 넘는%') AS overview_ok FROM cases WHERE slug = 'bongdaesan-fire-squirrel-arson';
SELECT title, occurred_at, occurred_at_precision FROM timeline_events WHERE case_id = (SELECT id FROM cases WHERE slug = 'bongdaesan-fire-squirrel-arson') AND title = '형기를 마치고 출소';
SELECT locale FROM case_translations WHERE case_id = (SELECT id FROM cases WHERE slug = 'bongdaesan-fire-squirrel-arson') AND content::text ~ '327|March 23|23 March|3月23日';

COMMIT;
