/** 검색엔진·공유 미리보기에 쓰는 사이트 기본 정보. 배포 주소는 SITE_URL로 정함 */
/** 공식 주소. 공유 링크·QR·canonical은 항상 이 주소로 */
export const CANONICAL_ORIGIN = "https://wishwind.org";
// 운영 환경의 검색·공유 주소는 배포 환경변수의 오래된 값과 관계없이 공식 도메인으로 통일함.
// 개발 환경에서는 SITE_URL을 지정할 수 있음.
export const SITE_URL = (
  process.env.NODE_ENV === "production" ? CANONICAL_ORIGIN : (process.env.SITE_URL ?? "http://localhost:3001")
).replace(/\/+$/, "");
export const SITE_NAME = "Wishwind";
/** 한글 검색에서도 이름이 잡히도록 제목·공유 이름에 함께 씀 */
export const SITE_NAME_KO = "위시윈드";
export const SITE_TITLE_NAME = `${SITE_NAME_KO} ${SITE_NAME}`;
export const SITE_DESCRIPTION =
  "위시윈드는 지난 사건을 함께 기억하고, 실종자가 돌아오길, 같은 일이 다시 없기를 바라는 곳입니다.";
export const SITE_KEYWORDS = ["미제사건", "사건 기록", "실종자", "실종자 찾기", "사건 파일", "Wishwind", "위시윈드"];
/** 공식 인스타그램 (홈 아래 링크, 검색엔진 sameAs) */
export const INSTAGRAM_URL = "https://www.instagram.com/wishwind.log/";

/** 위시윈드 공식 유튜브 채널 */
export const YOUTUBE_URL = "https://www.youtube.com/channel/UCKQV-Y0KekWMjfVbgWLasvA";

/** 후원 페이지 주소 (토스·카카오페이·Buy Me a Coffee 등). 비어 있으면 푸터에 응원 링크를 보이지 않음 */
export const SUPPORT_URL = process.env.NEXT_PUBLIC_SUPPORT_URL ?? "";
/** 한국어 화면의 국내 후원 플레이스 */
export const SUPPORT_URL_KO = "https://ctee.kr/place/wishwind";
