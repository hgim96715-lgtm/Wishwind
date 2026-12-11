import type { Metadata } from "next";
import { HomeV2 } from "@/components/home/v2/HomeV2";

// 대표 주소를 홈에만 지정함 (다른 페이지가 홈을 대표 주소로 물려받지 않게 레이아웃에서는 뺌)
export const metadata: Metadata = { alternates: { canonical: "/" } };

/**
 * 홈 (2026-12 개편): 히어로 → 바라몽 가이드 → OUR WISH → 둘러보기 4개 공간 → 나라별 사건 서랍
 * → 영상으로 다룬 사건 → 바라몽의 이야기·도움 → 푸터. 예전 홈 구성 요소(HomeContent 등)는 다른 방에서 계속 씀
 */
export default function Home() {
  return <HomeV2 />;
}
