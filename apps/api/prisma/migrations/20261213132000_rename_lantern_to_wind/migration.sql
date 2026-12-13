ALTER TABLE "missing_lantern_lightings" RENAME TO "missing_winds";
ALTER TABLE "missing_winds" RENAME CONSTRAINT "missing_lantern_lightings_pkey" TO "missing_winds_pkey";
ALTER TABLE "missing_winds" RENAME CONSTRAINT "missing_lantern_lightings_person_id_fkey" TO "missing_winds_person_id_fkey";
