-- 사건 소리로 듣기: 사건마다 한 번 만든 음성 파일(R2) 기록. 읽을 글이 바뀌면 hash가 달라져 다시 만듦
CREATE TABLE "case_audio" (
    "case_id" UUID NOT NULL,
    "locale" VARCHAR(5) NOT NULL,
    "hash" VARCHAR(16) NOT NULL,
    "key" VARCHAR(200) NOT NULL,
    "chars" INTEGER NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "case_audio_pkey" PRIMARY KEY ("case_id", "locale"),
    CONSTRAINT "case_audio_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
