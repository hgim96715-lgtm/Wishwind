# Railway PostgreSQL → Cloudflare R2 백업

백업 작업은 운영 API와 분리된 Railway Cron 서비스에서 `pg_dump`의 PostgreSQL 18 custom 형식으로 실행한다. 백업 전용 R2 버킷은 공개 접근을 사용하지 않는다. 앱 이미지 버킷에는 데이터베이스 백업을 저장하지 않는다.

## 서비스 설정

- 루트 디렉터리: `/ops/db-backup` (해당 디렉터리의 Dockerfile 사용)
- 실행 주기: `0 17 * * *` (UTC 기준 매일 17시, 한국 시간 다음 날 02시)
- `DATABASE_URL`: Railway Postgres 서비스의 내부 `DATABASE_URL` 참조
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`: 전용 버킷에만 접근할 수 있는 R2 S3 자격 증명
- `R2_BACKUP_BUCKET`: 비공개 백업 전용 버킷 이름

실행 시 PostgreSQL 덤프를 임시 파일에 만들고, `pg_restore --list`로 아카이브를 검사한다. R2 업로드 뒤 객체를 다시 내려받아 SHA-256을 비교하며, 실패하면 0이 아닌 종료 코드로 작업을 종료한다. 임시 디렉터리는 작업이 끝날 때 제거된다. Railway 실행 로그 및 실제 백업 객체를 확인해야 예약 설정이 작동한다고 판단할 수 있다.

이 설정은 자동 삭제나 보관 기간을 정하지 않는다. R2 사용량을 확인하고 보관 정책을 결정해야 한다. 실패 알림도 별도로 설정해야 한다.

## 복구 연습

실제 서비스 DB를 덮어쓰기 전에 R2의 백업 파일을 내려받아 별도의 빈 PostgreSQL 18 데이터베이스에 복원하고, 주요 테이블과 애플리케이션 동작을 확인한다.

```bash
pg_restore --list backup.dump
pg_restore --no-owner --no-acl --exit-on-error --dbname="$RESTORE_DATABASE_URL" backup.dump
```

백업에는 개인정보와 서비스 운영 정보가 포함될 수 있으므로 파일과 복구 DB에 대한 접근을 제한한다. `pg_dump`는 데이터베이스에 저장된 데이터만 백업하며 R2의 이미지 등 별도 객체는 포함하지 않는다.
