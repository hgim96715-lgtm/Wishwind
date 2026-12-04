# Cloudflare R2 이미지 저장소 설정

Wishwind는 두 가지 R2 버킷을 사용한다.

- **실종자 사진 버킷** (`R2_BUCKET`): 경찰청·FBI에서 가져온 실종자 사진, 관리실에서 직접 올린 대체 사진
- **릴 썸네일 버킷** (`R2_REEL_BUCKET`): 관리실 인스타그램 관리의 릴 썸네일 이미지

---

## Cloudflare 대시보드에서 버킷 만들기

- Cloudflare 대시보드 → R2 → `버킷 만들기`
- 위치 힌트: 없음(auto) 또는 아시아(APAC)
- 실종자 사진용 버킷(예: `wishwind-missing`)과 릴 썸네일용 버킷(예: `wishwind-reels`)을 각각 생성한다.
- 두 버킷 모두 퍼블릭 액세스는 **끄기**. API 서버만 읽고 쓴다.

## R2 API 토큰 발급

- Cloudflare 대시보드 → `내 프로필` → `API 토큰` → `토큰 만들기`
- 권한: `Cloudflare R2 Storage → 편집`
- 범위: `특정 계정` (Wishwind 계정 선택)
- 발급 후 보이는 `액세스 키 ID`와 `비밀 액세스 키`를 복사해 둔다. 이후 다시 볼 수 없다.
- 계정 ID는 대시보드 오른쪽 사이드바 → `계정 ID` 에서 확인한다. 32자리 소문자 16진수.

---

## Railway 환경변수 연결

Railway → 프로젝트 → API 서비스 → `Variables`에 아래 항목을 추가한다.

| 변수 | 예시 / 설명 |
|---|---|
| `R2_ACCOUNT_ID` | `a1b2c3d4...` (32자 계정 ID) |
| `R2_BUCKET` | `wishwind-missing` |
| `R2_REEL_BUCKET` | `wishwind-reels` |
| `R2_ACCESS_KEY_ID` | 발급받은 액세스 키 ID |
| `R2_SECRET_ACCESS_KEY` | 발급받은 비밀 액세스 키 |

- `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` 네 항목은 모두 채우거나 모두 비워야 한다. 하나라도 빠지면 앱 시작 시 오류가 발생한다.
- `R2_REEL_BUCKET`은 선택이다. 비우면 인스타그램 릴 썸네일 기능이 비활성화된다.
- 비밀값은 채팅이나 Git에 넣지 않는다.

---

## NestJS 클라이언트 구조

API는 `@nestjs/storage`의 `S3Disk`를 써서 Cloudflare R2 S3 호환 엔드포인트에 직접 접근한다.

```
엔드포인트: https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com
region:     auto
```

| 서비스 | 버킷 | 역할 |
|---|---|---|
| `MissingPhotoStorageService` | `R2_BUCKET` | 실종자 사진 저장·조회 |
| `ReelStorageService` | `R2_REEL_BUCKET` | 릴 썸네일 WebP 저장·조회·삭제 |

두 서비스 모두 환경변수가 비어 있으면 `disk` 없이 초기화되고, 실제 접근 시 `ServiceUnavailableException`을 반환한다.

---

## 설정 확인

Railway 배포 후 로그에서 `R2 설정은 계정 ID, 버킷…` 오류가 없는지 확인한다. 관리실 → 인스타그램 → 릴 항목의 썸네일 업로드가 정상 동작하면 `R2_REEL_BUCKET` 연결이 완료된 것이다.
