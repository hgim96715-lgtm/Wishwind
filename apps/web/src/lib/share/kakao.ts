/**
 * 카카오톡 공유. 한국에서 실종자 정보가 실제로 퍼지는 곳은 카톡 단톡방이라 따로 버튼을 둠.
 * - NEXT_PUBLIC_KAKAO_JS_KEY가 없으면 버튼을 숨김 (키 없이 배포해도 깨지지 않게)
 * - 카카오 디벨로퍼스에서 두 곳에 사이트 주소를 등록해야 동작함:
 *   [앱 > 플랫폼 키 > JavaScript SDK 도메인], [앱 > 제품 링크 관리 > 웹 도메인] (스크랩 공유는 여기 등록된 도메인만 읽음)
 * - SDK는 버튼을 처음 누를 때만 불러옴 (첫 화면 용량에 영향 없음)
 */
const SDK_VERSION = "2.8.2";
const SDK_SRC = `https://t1.kakaocdn.net/kakao_js_sdk/${SDK_VERSION}/kakao.min.js`;
// 카카오 공식 문서에 적힌 2.8.2의 SRI 값. 버전을 올리면 이 값도 함께 바꿔야 함
const SDK_INTEGRITY = "sha384-zt/G7/KfaRQ9dT/QIkS0ujMtzouJqzuSJcXVQu50x0rl/+mD1dc70AeOejVbMD9E";

const KAKAO_KEY = process.env.NEXT_PUBLIC_KAKAO_JS_KEY ?? "";
export const kakaoShareEnabled = KAKAO_KEY.length > 0;

interface KakaoSdk {
  init(key: string): void;
  isInitialized(): boolean;
  Share: {
    /** 주소의 공유 미리보기(og:title·og:image)를 읽어 카드로 보냄 */
    sendScrap(settings: { requestUrl: string }): void;
  };
}

declare global {
  interface Window {
    Kakao?: KakaoSdk;
  }
}

let loading: Promise<KakaoSdk> | null = null;

function loadSdk(): Promise<KakaoSdk> {
  if (window.Kakao) return Promise.resolve(window.Kakao);
  loading ??= new Promise<KakaoSdk>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SDK_SRC;
    script.integrity = SDK_INTEGRITY;
    script.crossOrigin = "anonymous";
    script.async = true;
    script.onload = () => (window.Kakao ? resolve(window.Kakao) : reject(new Error("kakao sdk missing")));
    script.onerror = () => {
      loading = null;
      reject(new Error("kakao sdk load failed"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/**
 * 링크만 보내면 카카오가 페이지의 공유 미리보기(전단 형식 이미지·제목)를 읽어 카드로 만듦.
 * 미리보기를 한 곳(og 이미지)에서만 관리하려고 문구를 따로 넣지 않음
 */
export async function shareToKakao(url: string) {
  if (!kakaoShareEnabled) throw new Error("kakao key missing");
  const kakao = await loadSdk();
  if (!kakao.isInitialized()) kakao.init(KAKAO_KEY);
  kakao.Share.sendScrap({ requestUrl: url });
}
