# 관리실 유튜브 성과 연결

- YouTube Data API v3와 YouTube Analytics API를 활성화한다.
- Google Cloud에서 별도의 웹 애플리케이션 OAuth 클라이언트를 사용하고 승인된 리디렉션 URI에 `https://wishwind.vercel.app/admin/youtube/callback`을 등록한다. 기존 사용자 로그인 클라이언트 설정은 유지한다.
- OAuth 동의 화면의 공개 상태와 테스트 사용자 설정을 확인한다. 테스트 상태에서는 갱신 토큰 만료 정책으로 재연결이 필요할 수 있다.
- Railway API 서비스에 `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REDIRECT_URI`를 설정한다. 리디렉션 URI는 위와 정확히 일치해야 한다. 비밀값은 채팅이나 Git에 넣지 않는다.
- `ADMIN_SESSION_SECRET`으로 갱신 토큰을 암호화한다. 이 비밀을 바꾸면 기존 토큰을 복호화할 수 없으므로 관리실에서 유튜브 계정을 다시 연결한다.
- 데이터베이스 마이그레이션을 적용한 뒤 API와 웹을 배포한다.
- 관리실의 성과 분석 → 유튜브 성과에서 Google 계정을 연결하고 요청되는 유튜브 읽기 및 분석 읽기 권한을 검토한다. Wishwind 채널을 선택한다.
- 데이터는 첫 연결 시와 이후 6시간마다 갱신하며, 관리실에서 수동으로 다시 수집할 수 있다. 연결 해제 시 Google 토큰을 취소하고 저장된 토큰과 스냅샷을 삭제한다.
- 동영상 목록은 최근 업로드 최대 50개다. Analytics API에는 처리 지연 및 소량 데이터 제한이 있을 수 있다. 쇼츠 여부는 Analytics의 `creatorContentType`으로 표시하며 데이터가 없으면 미확인으로 남긴다.
