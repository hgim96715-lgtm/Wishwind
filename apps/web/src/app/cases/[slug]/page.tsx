import { HomeLogo } from "@/components/common/HomeLogo";
import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { Suspense } from "react";
import { getCase } from "@/lib/cases/api";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import {
  CaseDetailSkeleton,
  CaseDetailView,
} from "@/components/cases/CaseDetailView";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";

/** 사건마다 제목·요약을 검색 결과와 공유 미리보기에 씀 */
export async function generateMetadata({ params }: PageProps<"/cases/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await caseForMeta(slug);
  if (!data) return { title: "사건 파일" };
  const description = data.summary.length > 155 ? `${data.summary.slice(0, 154)}…` : data.summary;
  const path = `/cases/${encodeURIComponent(slug)}`;
  return {
    title: data.title,
    description,
    alternates: { canonical: path },
    // openGraph·twitter는 통째로 덮어써지므로 공유 이미지도 다시 넣음
    openGraph: {
      type: "article",
      title: data.title,
      description,
      url: path,
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: data.title }],
    },
    twitter: { card: "summary_large_image", title: data.title, description, images: ["/og-image.png"] },
  };
}

async function caseForMeta(slug: string) {
  "use cache";
  cacheLife("minutes");
  try {
    return await getCase(slug);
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
        image: `${SITE_URL}/og-image.png`,
        ...(data.updatedAt && { dateModified: data.updatedAt }),
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "사건방", item: `${SITE_URL}/cases` },
          { "@type": "ListItem", position: 3, name: data.title, item: url },
        ],
      },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json).replace(/</g, "\\u003c") }} />;
}

// generateStaticParams 없이 쓰므로 params는 요청 시점 데이터임 → Suspense 안에서만 꺼냄
export default function CasePage({ params }: PageProps<"/cases/[slug]">) {
  return (
    <main className="case-direct-screen mx-auto w-full max-w-3xl px-6 pt-6 md:px-10 md:pt-0">
      <MobileSiteHeader />
      <div className="case-desktop-logo hidden md:block"><HomeLogo /></div>
      <Link
        href="/cases"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          fontFamily: "monospace",
          fontSize: "10px",
          fontWeight: 800,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: "var(--brand-fg)",
          border: "1.5px solid var(--brand-fg)",
          borderRadius: "3px",
          padding: "4px 10px",
          textDecoration: "none",
          transform: "rotate(-2.5deg) translateZ(0)",
          outline: "1px solid var(--brand-fg)",
          outlineOffset: "2px",
          opacity: 0.8,
          userSelect: "none",
          marginBottom: "1rem",
          width: "fit-content",
        }}
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
          <path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>
        </svg>
        캐비닛으로
      </Link>
      <Suspense fallback={null}>{params.then(({ slug }) => <CaseJsonLd slug={slug} />)}</Suspense>
      <Suspense fallback={<CaseDetailSkeleton />}>
        {params.then(({ slug }) => (
          <CaseDetailView slug={slug} />
        ))}
      </Suspense>
    </main>
  );
}
