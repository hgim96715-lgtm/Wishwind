import { Suspense } from "react";
import { getLocale } from "@/i18n/server";
import { AccountLink } from "@/components/home/AccountLink";
import { HomeLogo } from "@/components/common/HomeLogo";
import { LangSwitch } from "@/components/common/LangSwitch";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { SiteMenu } from "@/components/home/HomeContent";
import { HomeLangProvider } from "@/components/home/HomeLangContext";
import { loadHomeData } from "./data";
import { Hero } from "./Hero";
import { Guide } from "./Guide";
import { Rooms } from "./Rooms";
import { Drawers } from "./Drawers";
import { Footer, Gallery, StoriesAndHelp, Wish } from "./Sections";
import { v2Fonts } from "@/components/v2/fonts";
import { RevealOnView, WindTrail } from "./Motion";
import "./home-v2.css";


async function HomeBody() {
  const locale = await getLocale();
  const lang = locale === "en" ? "en" : "ko";
  const data = await loadHomeData(locale);
  return (
    <>
      {/* 바람의 길이 지나가는 구간: 히어로 → 바라몽 가이드 → OUR WISH → 둘러보기 */}
      <div className="hv2-flow">
        <WindTrail />
        <div className="hv2-wrap">
          <Hero stats={data.stats} lang={lang} />
          <div data-trail><Guide data={data} lang={lang} /></div>
          <Wish lang={lang} />
          <Rooms lang={lang} recent={data.recent} missing={data.stats.missing} changes={data.changes} briefing={data.briefing} />
        </div>
      </div>
      <div className="hv2-wrap">
        <Drawers drawers={data.drawers} lang={lang} />
        <Gallery reels={data.reels} total={data.stats.videos} lang={lang} />
        <StoriesAndHelp stories={data.stories} lang={lang} />
        <Footer lang={lang} />
      </div>
      <RevealOnView />
    </>
  );
}

function HomeSkeleton() {
  return (
    <div className="hv2-wrap" aria-hidden>
      <div className="hv2-hero"><div className="h-64 w-full max-w-md rounded-3xl bg-[color:var(--hair)] opacity-40" /></div>
    </div>
  );
}

/** 2026-12 개편 홈. 아카이브 전체의 얼굴: 사건 하나를 크게 내세우지 않음 */
export function HomeV2() {
  return (
    <HomeLangProvider>
      <div className={`hv2 ${v2Fonts}`}>
        <header className="hv2-head">
          <HomeLogo className="hv2-head__logo" />
          <div className="hv2-head__tools">
            <LangSwitch />
            <span className="hidden md:inline-flex"><ThemeToggle /></span>
            <SiteMenu accountLink={<Suspense fallback={null}><AccountLink /></Suspense>} />
          </div>
        </header>
        <main>
          <Suspense fallback={<HomeSkeleton />}>
            <HomeBody />
          </Suspense>
        </main>
      </div>
    </HomeLangProvider>
  );
}
