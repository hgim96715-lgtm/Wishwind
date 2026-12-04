import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountLink } from "@/components/home/AccountLink";
import { DidYouKnow } from "@/components/home/DidYouKnow";
import { DidYouKnowHeading } from "@/components/home/DidYouKnowHeading";
import { ReelCases } from "@/components/home/ReelCases";
import { HomeNewsServer } from "@/components/home/HomeNewsServer";
import { HomeNewsSkeleton } from "@/components/home/HomeNews";
import { AccountLinkSkeleton, DidYouKnowSkeleton, ReelCasesSkeleton } from "@/components/home/HomeSkeletons";
import { HomeContent } from "@/components/home/HomeContent";
import { HomeWindHero } from "@/components/home/HomeWindHero";
import { HomeWindField } from "@/components/home/HomeWindField";
import { WeeklyCaseFile } from "@/components/home/WeeklyCaseFile";

// 대표 주소를 홈에만 지정함 (다른 페이지가 홈을 대표 주소로 물려받지 않게 레이아웃에서는 뺌)
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <link rel="preload" as="image" href="/wishwind-logo-dark-480.webp" fetchPriority="high" />
    <HomeContent
      accountLink={
        <Suspense fallback={<AccountLinkSkeleton />}>
          <AccountLink />
        </Suspense>
      }
      hero={
        // 사건 목록을 받기 전에도 언덕과 문장은 바로 보임
        <Suspense fallback={<HomeWindField items={[]} />}>
          <HomeWindHero />
        </Suspense>
      }
      top={
        // 이번 주 사건을 정하지 않은 주에는 빈 상자가 깜빡이지 않도록 자리를 잡지 않음
        <Suspense fallback={null}>
          <WeeklyCaseFile />
        </Suspense>
      }
    >
      {/* 릴스를 보고 온 사람이 방금 본 사건을 바로 찾는 곳 */}
      <Suspense fallback={<ReelCasesSkeleton />}>
        <ReelCases />
      </Suspense>

      {/* 오늘의 기념일 or 대표 사건 카드 */}
      <section aria-label="바라몽의 이야기" className="mb-16 md:mb-24">
        <DidYouKnowHeading isToday={false} />
        <Suspense fallback={<DidYouKnowSkeleton />}>
          <DidYouKnow />
        </Suspense>
      </section>

      {/* 홈 새소식 미리보기 — 임시 비활성화 */}
      {/* <Suspense fallback={<HomeNewsSkeleton />}>
        <HomeNewsServer />
      </Suspense> */}
    </HomeContent>
    </>
  );
}
