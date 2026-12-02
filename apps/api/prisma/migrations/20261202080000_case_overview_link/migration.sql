ALTER TABLE "cases" ADD COLUMN "overview_link_label" VARCHAR(100), ADD COLUMN "overview_link_url" VARCHAR(1000);

UPDATE "cases" SET "overview_link_label" = '실제 추모 동상 보기', "overview_link_url" = 'https://paulaslater.com/sculpture/steven-stayner-missing-childrens-memorial/' WHERE "slug" = 'steven-stayner-abduction-1972';
