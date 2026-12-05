/** 검색엔진·공유 미리보기에 쓰는 사이트 기본 정보. 배포 주소는 SITE_URL로 정함 */
/** 공식 주소. 공유 링크·QR·canonical은 vercel.app이 아니라 이 주소로 */
export const CANONICAL_ORIGIN = "https://wishwind.org";
// SITE_URL을 정했으면 그 값, 운영 배포면 공식 주소, 미리보기 배포는 그 배포 주소, 아무것도 없으면 로컬
export const SITE_URL = (
  process.env.SITE_URL ??
  (process.env.VERCEL_ENV === "production"
    ? CANONICAL_ORIGIN
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3001")
).replace(/\/+$/, "");
export const SITE_NAME = "Wishwind";
export const SITE_DESCRIPTION =
  "지난 사건을 함께 기억하고, 실종자가 돌아오길, 같은 일이 다시 없기를 바라는 곳입니다.";
export const SITE_KEYWORDS = ["미제사건", "사건 기록", "실종자", "실종자 찾기", "사건 파일", "Wishwind", "위시윈드"];
/** 공식 인스타그램 (홈 아래 링크, 검색엔진 sameAs) */
export const INSTAGRAM_URL = "https://www.instagram.com/wishwind.official/";

/** 위시윈드 공식 유튜브 채널 */
export const YOUTUBE_URL = "https://www.youtube.com/channel/UCKQV-Y0KekWMjfVbgWLasvA";
