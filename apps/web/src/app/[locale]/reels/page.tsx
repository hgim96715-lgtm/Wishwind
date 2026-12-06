import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/metadata";
import { Suspense } from "react";
import { FaInstagram, FaYoutube } from "react-icons/fa";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { HomeLangProvider } from "@/components/home/HomeLangContext";
import { HomeReelCard } from "@/components/home/ReelCasesDisplay";
import { SceneBanner } from "@/components/scene/SceneBanner";
import { getReelCases } from "@/lib/cases/api";
import { INSTAGRAM_URL, YOUTUBE_URL } from "@/lib/site";
import type { Locale } from "@/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getT();
  return pageMeta(locale, "/reels", { title: t.rooms.reels.title, description: t.rooms.reels.meta });
}

const TEXT = {
  ko: {
    channelTitle: "새 영상은 채널에서 먼저 올라와요",
    channelBody: "수채화 카드뉴스와 짧은 영상으로 지난 사건을 다시 이야기합니다.",
    instagram: "인스타그램",
    youtube: "유튜브",
    loadFailed: "사건 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
    empty: "아직 영상에 연결된 사건이 없습니다.",
    total: (n: number) => `모두 ${n}건`,
  },
  en: {
    channelTitle: "New videos go up on our channels first",
    channelBody: "We retell past cases in watercolor card stories and short videos.",
    instagram: "Instagram",
    youtube: "YouTube",
    loadFailed: "Couldn't load the cases. Please try again in a moment.",
    empty: "No cases are linked to videos yet.",
    total: (n: number) => `${n} ${n === 1 ? "case" : "cases"}`,
  },
};

export default async function ReelCasesPage() {
  const { t, locale } = await getT();
  const tx = TEXT[locale === "en" ? "en" : "ko"];
  return (
    <div className="home-scene flex flex-1 flex-col">
      <main className="relative mx-auto w-full max-w-5xl flex-1 px-6 pb-20">
        <MobileSiteHeader overlay />
        <SceneBanner
          title={t.rooms.reels.title}
          description={t.rooms.reels.description}
          character="video"
        />
        <Suspense fallback={<ReelGridSkeleton />}>
          <ReelCaseList tx={tx} locale={locale} />
        </Suspense>

        <section className="mt-20 flex flex-col gap-5 border-t border-line pt-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-extrabold">{tx.channelTitle}</h2>
            <p className="mt-1.5 text-sm text-muted">{tx.channelBody}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90">
              <FaInstagram aria-hidden className="size-4" /> {tx.instagram}
            </a>
            <a href={YOUTUBE_URL} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-5 text-sm font-semibold transition-colors hover:bg-foreground hover:text-background">
              <FaYoutube aria-hidden className="size-4" /> {tx.youtube}
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}

function ReelGridSkeleton() {
  return (
    <><div aria-hidden className="mt-4 h-5 w-20 rounded bg-line/50 motion-safe:animate-pulse" /><ul aria-hidden className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => <li key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-surface" />)}
    </ul></>
  );
}

async function ReelCaseList({ tx, locale }: { tx: (typeof TEXT)["ko"]; locale: Locale }) {
  let items: Awaited<ReturnType<typeof getReelCases>>;
  try {
    items = await getReelCases(true, locale);
  } catch {
    return <p className="mt-6 rounded-2xl bg-surface px-6 py-10 text-center text-sm text-muted">{tx.loadFailed}</p>;
  }
  if (items.length === 0) return <p className="mt-6 rounded-2xl bg-surface px-6 py-10 text-center text-sm text-muted">{tx.empty}</p>;
  return (
    <HomeLangProvider>
      <p className="mt-4 text-sm text-muted">{tx.total(items.length)}</p>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
        {items.map((c, i) => (
          <li key={c.slug} className="min-w-0">
            <HomeReelCard c={c} eager={i < 8} highPriority={i === 0} latest={i === 0} />
          </li>
        ))}
      </ul>
    </HomeLangProvider>
  );
}
