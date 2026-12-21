import { Suspense } from "react";
import { getLocale } from "@/i18n/server";
import { SiteHeader } from "@/components/v2/SiteHeader";
import { HomeLangProvider } from "@/components/home/HomeLangContext";
import { loadHomeData } from "./data";
import { Hero } from "./Hero";
import { Guide } from "./Guide";
import { Rooms } from "./Rooms";
import { Drawers } from "./Drawers";
import { Footer, Gallery, StoriesAndHelp, Wish } from "./Sections";
import { SupportCard } from "@/components/support/SupportCard";
import { v2Fonts } from "@/components/v2/fonts";
import { IgJump, RevealOnView, WindTrail } from "./Motion";
import "./home-v2.css";


async function HomeBody() {
  const locale = await getLocale();
  const lang = locale === "en" ? "en" : "ko";
  const data = await loadHomeData(locale);
  return (
    <>
      {/* 바람의 길이 지나가는 구간: 히어로부터 '도움이 필요할 때'까지 */}
      <div className="hv2-flow">
        <WindTrail />
        <div className="hv2-wrap">
          <Hero stats={data.stats} lang={lang} />
          <div data-trail><Guide data={data} lang={lang} /></div>
          <Wish lang={lang} />
          <Rooms lang={lang} recent={data.recent} missing={data.stats.missing} changes={data.changes} briefing={data.briefing} />
          <Drawers drawers={data.drawers} counts={data.drawerCounts} lang={lang} />
          <Gallery reels={data.reels} total={data.stats.videos} lang={lang} />
          <StoriesAndHelp stories={data.stories} lang={lang} />
        </div>
      </div>
      <div className="hv2-wrap">
        <SupportCard lang={lang} className="mt-16 mb-4" />
        <Footer lang={lang} />
      </div>
      <RevealOnView />
      <IgJump />
    </>
  );
}

function HomeSkeleton() {
  return (
    <div className="hv2-wrap" role="status" aria-label="불러오는 중">
      <div className="hv2-hero">
        <div className="hv2-hero__copy sk-stack">
          <span className="sk-line" style={{ width: "9rem" }} />
          <span className="sk-line sk-line--xl" style={{ width: "min(100%, 22rem)" }} />
          <span className="sk-line sk-line--xl" style={{ width: "min(80%, 17rem)" }} />
          <span className="sk-line" style={{ width: "min(100%, 24rem)" }} />
        </div>
        <div className="hv2-hero__facts sk-row" style={{ marginTop: "1.6rem" }}>
          {[0, 1, 2].map((i) => <span key={i} className="sk" style={{ width: "5.2rem", height: "3.2rem" }} />)}
        </div>
        <div className="sk-blob" style={{ width: "min(70vw, 16rem)", aspectRatio: "1", margin: "2.2rem auto 0" }} />
      </div>
    </div>
  );
}

/** 2026-12 개편 홈. 아카이브 전체의 얼굴: 사건 하나를 크게 내세우지 않음 */
export function HomeV2() {
  return (
    <HomeLangProvider>
      <div className={`hv2 ${v2Fonts}`}>
        <SiteHeader />
        <main>
          <Suspense fallback={<HomeSkeleton />}>
            <HomeBody />
          </Suspense>
        </main>
      </div>
    </HomeLangProvider>
  );
}
