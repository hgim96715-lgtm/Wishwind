import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/metadata";
import { Suspense } from "react";
import { FaInstagram, FaYoutube } from "react-icons/fa";
import { HomeLangProvider } from "@/components/home/HomeLangContext";
import { ReelTheater } from "@/components/home/v2/ReelTheater";
import { PageHero, PageShell, SectionHead } from "@/components/v2/PageShell";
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
    <PageShell room="reels">
      <PageHero room="reels" eyebrow="On Screen" title={t.rooms.reels.title} lede={t.rooms.reels.description} character="video" />
      <section className="pv2-section !pt-4" aria-labelledby="reels-title">
        <SectionHead id="reels-title" eyebrow="Latest first" title={locale === "en" ? "Watch, then read the full record" : "영상을 보고, 기록을 이어 읽기"} />
        <Suspense fallback={<ReelGridSkeleton />}>
          <ReelCaseList tx={tx} locale={locale} />
        </Suspense>
      </section>

      <section className="pv2-card pv2-note">
        <div>
          <h2>{tx.channelTitle}</h2>
          <p>{tx.channelBody}</p>
        </div>
        <div className="pv2-note__ctas">
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer noopener" className="hv2-cta">
            <FaInstagram aria-hidden /> {tx.instagram}
          </a>
          <a href={YOUTUBE_URL} target="_blank" rel="noreferrer noopener" className="hv2-cta hv2-cta--ghost">
            <FaYoutube aria-hidden /> {tx.youtube}
          </a>
        </div>
      </section>
    </PageShell>
  );
}

function ReelGridSkeleton() {
  return (
    <><span aria-hidden className="sk-line" style={{ display: "block", width: "5rem", marginTop: "1rem" }} /><ul aria-hidden className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => <li key={i} className="sk" style={{ aspectRatio: "3 / 4", borderRadius: "1rem" }} />)}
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
      <ReelTheater items={items} lang={locale === "en" ? "en" : "ko"} layout="grid" />
    </HomeLangProvider>
  );
}
