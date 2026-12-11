import { EB_Garamond, Gowun_Batang } from "next/font/google";

// 확정 글꼴: 한글 제목 고운 바탕, 영문 제목 EB Garamond (둘 다 무료 OFL). 본문은 사이트 공통 프리텐다드
const gowun = Gowun_Batang({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-gowun", display: "swap", preload: false });
const garamond = EB_Garamond({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-garamond", display: "swap" });

/** 홈과 새 방 페이지에서 같이 쓰는 제목 글꼴 변수 */
export const v2Fonts = `${gowun.variable} ${garamond.variable}`;
