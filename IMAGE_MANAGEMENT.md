# 이미지 관리

Wishwind에서 이미지를 쓰는 곳은 두 가지다.

| 용도 | 버킷 (환경변수) | 담당 서비스 |
|---|---|---|
| 실종자 사진 | `R2_BUCKET` | `MissingPhotoStorageService` |
| 인스타그램 릴 썸네일 | `R2_REEL_BUCKET` | `ReelStorageService` |

---

## 실종자 사진 흐름

### 출처별 사진 처리

동기화 주기(기본 6시간)마다 `MissingSyncService`가 FBI와 경찰청 안전Dream에서 데이터를 받아 DB에 반영한다.

**FBI**
- `fbi-missing.mapper.ts`가 각 항목의 이미지 배열에서 URL을 꺼내 `photoUrl`(원본 또는 large)과 `thumbUrl`(thumb)에 넣는다.
- 사진은 FBI 서버에 그대로 두고, URL만 DB에 저장한다. R2에 복사하지 않는다.

**경찰청 안전Dream(Safe182)**
- `safe182.mapper.ts`가 `msspsnIdntfccd`(식별코드)와 `tknphotolength`(사진 존재 여부)로 사진 URL을 조합한다.
- `photoUrl`과 `thumbUrl`에 같은 URL을 넣는다.

### R2에 저장하는 경우

`MissingPhotoStorageService`는 `R2_BUCKET`에 연결된 `S3Disk`를 감싼 서비스다. 외부 URL로 받아올 수 없는 경우나 관리실에서 직접 사진을 올릴 때 R2를 쓴다.

```
R2_BUCKET/
└── missing/
    └── <uuid>.webp   ← 관리실에서 올린 사진
```

---

## 관리실 UI 연결

관리실 → **실종자 관리** (`/admin/missing`)

- 실종자 목록 조회: 이름 검색, 출처 필터(전체 / 안전Dream / FBI), 페이지당 30명
- **브리핑룸 소개 제외**: 특정 인원을 "오늘 기억해 주세요" 무작위 소개 대상에서 뺄 수 있다. 제외해도 정원에서는 계속 보인다.

사진 대체 업로드는 `MissingPhotoStorageService`가 연결된 뒤 추가될 예정이다.

---

## 실종아동협회 이미지 적용

경찰청 안전Dream에서 사진을 제공하지 않는 경우, 실종아동협회나 가족이 별도로 제공한 사진을 사용할 수 있다.

1. 사진 파일을 WebP로 변환·리사이즈한다(관리실이 자동으로 처리하면 별도 변환 불필요).
2. 관리실에서 해당 실종자를 찾아 사진을 올린다. 업로드된 파일은 R2 버킷(`R2_BUCKET`)에 저장되고 DB의 `photoUrl`·`thumbUrl`이 갱신된다.
3. 다음 동기화 주기에 외부 API가 사진을 반환하더라도, 관리실에서 올린 사진이 우선 적용된다.
4. 사진을 삭제하거나 교체할 때는 관리실에서 처리한다. 이전 R2 오브젝트는 교체 시 삭제된다.

### 주의사항

- 사진 사용 전 제공 기관 또는 가족에게 동의를 받는다.
- 사진을 직접 올리면 관리실에서 출처와 저작권 정보를 함께 기록한다.
- 동기화가 사진을 덮어쓰지 않도록 `overridePhoto` 플래그를 확인한다(구현 시 추가 예정).

---

## 릴 썸네일 흐름

관리실 → **인스타그램** → 릴 항목 생성·수정 시 `thumbnailData`(WebP base64)를 받아 `ReelStorageService.put()`이 R2에 올린다.

```
R2_REEL_BUCKET/
└── reels/
    └── <uuid>.webp
```

- DB에는 R2 오브젝트 키만 저장된다.
- DB 저장이 실패하면 올린 R2 오브젝트를 즉시 삭제한다.
- 사진 서빙: API가 R2에서 버퍼를 읽어 `image/webp`로 반환한다(`ReelStorageService.read(key)`).

자세한 R2 버킷 설정은 [CLOUDFLARE_R2_SETUP.md](CLOUDFLARE_R2_SETUP.md)를 참고한다.
