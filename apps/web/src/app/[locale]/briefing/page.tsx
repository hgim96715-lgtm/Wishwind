import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/metadata";
import Link from "@/i18n/Link";
import { Suspense } from "react";
import { LuArrowRight } from "react-icons/lu";
import { BriefingFeed, BriefingSkeleton } from "@/components/briefing/BriefingFeed";
import { PageHero, PageShell } from "@/components/v2/PageShell";

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getT();
  return pageMeta(locale, "/briefing", { title: t.rooms.briefing.title, description: t.rooms.briefing.meta });
}

export default async function BriefingPage() {
  const { t, locale } = await getT();
  const en = locale === "en";
  return (
    <PageShell room="briefing">
      <PageHero room="briefing" eyebrow="Wind Briefing" title={t.rooms.briefing.title} lede={t.rooms.briefing.description} character="briefing" />
      <div className="pv2-briefing">
        <Suspense fallback={<BriefingSkeleton label={en ? "Loading the briefing" : undefined} />}>
          <BriefingFeed />
        </Suspense>
      </div>

      <section className="pv2-card pv2-note">
        <div>
          <h2>{en ? "Found a mistake, or have a suggestion?" : "잘못된 내용을 찾았거나, 바라는 점이 있나요?"}</h2>
          <p>{en ? "Send us a correction, question or feedback, and we'll check it and reply." : "정정 요청, 문의, 의견을 남겨 주시면 확인하고 답변드립니다."}</p>
        </div>
        <div className="pv2-note__ctas">
          <Link href="/contact" className="hv2-cta">{en ? "Send feedback" : "문의·의견 보내기"} <LuArrowRight aria-hidden /></Link>
        </div>
      </section>
    </PageShell>
  );
}
