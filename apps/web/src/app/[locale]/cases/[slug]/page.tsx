import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Suspense } from "react";
import { getCase } from "@/lib/cases/api";
import { localizePath } from "@/i18n/config";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import {
  CaseDetailSkeleton,
  CaseDetailView,
} from "@/components/cases/CaseDetailView";
import { CaseSheet } from "@/components/cases/CaseSheet";
import { PageShell } from "@/components/v2/PageShell";

/** 사건마다 제목·요약을 검색 결과와 공유 미리보기에 씀 */
export async function generateMetadata({ params }: PageProps<"/[locale]/cases/[slug]">): Promise<Metadata> {
  const { slug, locale } = await params;
  const data = await caseForMeta(slug, locale === "en" ? "en" : undefined);
  if (!data) return { title: locale === "en" ? "Case file" : "사건 파일" };
  const description = data.summary.length > 155 ? `${data.summary.slice(0, 154)}…` : data.summary;
  const path = `/cases/${encodeURIComponent(slug)}`;
  return {
    title: data.title,
    description,
    alternates: { canonical: localizePath(path, locale === "en" ? "en" : "ko"), languages: { ko: path, en: `/en${path}`, "x-default": path } },
    // openGraph·twitter는 통째로 덮어써지므로 공유 이미지도 다시 넣음
    openGraph: {
      type: "article",
      title: data.title,
      description,
      url: path,
      images: [{ url: "/og-image.png?v=2", width: 1200, height: 630, alt: data.title }],
    },
    twitter: { card: "summary_large_image", title: data.title, description, images: ["/og-image.png?v=2"] },
  };
}

async function caseForMeta(slug: string, locale?: "en") {
  "use cache";
  cacheLife("minutes");
  try {
    return await getCase(slug, locale);
  } catch {
    return null;
  }
}

/** 검색 결과용 구조화 데이터: 사건 글(Article)과 경로(BreadcrumbList). 제목은 `<`를 이스케이프해 넣음 */
async function CaseJsonLd({ slug }: { slug: string }) {
  const data = await caseForMeta(slug);
  if (!data) return null;
  const url = `${SITE_URL}/cases/${encodeURIComponent(slug)}`;
  const json = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${url}#article`,
        headline: data.title,
        description: data.summary,
        inLanguage: "ko-KR",
        mainEntityOfPage: url,
        image: `${SITE_URL}/og-image.png?v=2`,
        ...(data.updatedAt && { dateModified: data.updatedAt }),
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "사건 기록실", item: `${SITE_URL}/cases` },
          { "@type": "ListItem", position: 3, name: data.title, item: url },
        ],
      },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json).replace(/</g, "\\u003c") }} />;
}

// generateStaticParams 없이 쓰므로 params는 요청 시점 데이터임 → Suspense 안에서만 꺼냄
export default function CasePage({ params }: PageProps<"/[locale]/cases/[slug]">) {
  return (
    <PageShell room="cases">
      <CaseSheet mode="page" closeHref="/cases">
        <Suspense fallback={null}>{params.then(({ slug }) => <CaseJsonLd slug={slug} />)}</Suspense>
        <Suspense fallback={<CaseDetailSkeleton />}>
          {params.then(({ slug }) => <CaseDetailView slug={slug} />)}
        </Suspense>
      </CaseSheet>
    </PageShell>
  );
}
