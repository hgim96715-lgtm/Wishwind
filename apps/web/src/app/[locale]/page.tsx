import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountLink } from "@/components/home/AccountLink";
import { DidYouKnow } from "@/components/home/DidYouKnow";
import { DidYouKnowHeading } from "@/components/home/DidYouKnowHeading";
import { ReelCases } from "@/components/home/ReelCases";
import { HomeNewsServer } from "@/components/home/HomeNewsServer";
import { HomeNewsSkeleton } from "@/components/home/HomeNews";
import { AccountLinkSkeleton, DidYouKnowSkeleton, ReelCasesSkeleton } from "@/components/home/HomeSkeletons";
import { HomeContent, HomeFooter } from "@/components/home/HomeContent";
import { HomeStory } from "@/components/home/HomeStory";
import { HomeStoryScene } from "@/components/home/HomeStoryScene";
import { TodayMemorial } from "@/components/home/TodayMemorial";
import { WeeklyCaseFile } from "@/components/home/WeeklyCaseFile";

// 대표 주소를 홈에만 지정함 (다른 페이지가 홈을 대표 주소로 물려받지 않게 레이아웃에서는 뺌)
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
    <HomeContent
      accountLink={
        <Suspense fallback={<AccountLinkSkeleton />}>
          <AccountLink />
        </Suspense>
      }
      hero={<Suspense fallback={<HomeStoryScene />}><HomeStory /></Suspense>}
      top={
        // 이번 주 사건을 정하지 않은 주에는 빈 상자가 깜빡이지 않도록 자리를 잡지 않음
        <>
          {/* 오늘이 기념일인 날에만 보이는 한 줄 (아닌 날은 아무것도 그리지 않음) */}
          <Suspense fallback={null}>
            <TodayMemorial />
          </Suspense>
          <div className="reel-first">
            <Suspense fallback={<ReelCasesSkeleton />}>
              <ReelCases titleId="reel-cases-title-first" />
            </Suspense>
          </div>
          <Suspense fallback={null}>
            <WeeklyCaseFile />
          </Suspense>
        </>
      }
    >
      {/* 릴스를 보고 온 사람이 방금 본 사건을 바로 찾는 곳 */}
      <div className="reel-normal">
        <Suspense fallback={<ReelCasesSkeleton />}>
          <ReelCases />
        </Suspense>
      </div>

      {/* 오늘의 기념일 or 대표 사건 카드 */}
      <Suspense fallback={<section aria-label="바라몽의 이야기" className="mb-16 md:mb-24"><DidYouKnowHeading isToday={false} /><DidYouKnowSkeleton /></section>}>
        <section aria-label="바라몽의 이야기" className="mb-16 md:mb-24">
          <DidYouKnowHeading isToday={false} />
          <DidYouKnow />
        </section>
        <HomeFooter />
      </Suspense>

      {/* 홈 새소식 미리보기 — 임시 비활성화 */}
      {/* <Suspense fallback={<HomeNewsSkeleton />}>
        <HomeNewsServer />
      </Suspense> */}
    </HomeContent>
    </>
  );
}
