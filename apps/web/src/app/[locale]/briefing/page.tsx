import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/metadata";
import Link from "@/i18n/Link";
import { Suspense } from "react";
import { BriefingFeed, BriefingSkeleton } from "@/components/briefing/BriefingFeed";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { SceneBanner } from "@/components/scene/SceneBanner";

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getT();
  return pageMeta(locale, "/briefing", { title: t.rooms.briefing.title, description: t.rooms.briefing.meta });
}

export default async function BriefingPage() {
  const { t, locale } = await getT();
  const en = locale === "en";
  return (
    <div className="home-scene flex flex-1 flex-col">
      <main className="relative mx-auto w-full max-w-5xl flex-1 px-6 pb-16">
        <MobileSiteHeader overlay />
        <SceneBanner
          title={t.rooms.briefing.title}
          description={t.rooms.briefing.description}
          character="briefing"
        />
        <Suspense fallback={<BriefingSkeleton label={en ? "Loading the briefing" : undefined} />}>
          <BriefingFeed />
        </Suspense>

        <section className="mt-20 flex flex-col gap-5 border-t border-line pt-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight">{en ? "Found a mistake, or have a suggestion?" : "잘못된 내용을 찾았거나, 바라는 점이 있나요?"}</h2>
            <p className="mt-1.5 text-sm text-muted">{en ? "Send us a correction, question or feedback, and we'll check it and reply." : "정정 요청, 문의, 의견을 남겨 주시면 확인하고 답변드립니다."}</p>
          </div>
          <Link
            href="/contact"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
          >
            {en ? "Send feedback" : "문의·의견 보내기"}
          </Link>
        </section>
      </main>
    </div>
  );
}
