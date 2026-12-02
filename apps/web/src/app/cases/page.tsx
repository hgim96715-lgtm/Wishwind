import { HomeLogo } from "@/components/common/HomeLogo";
import type { Metadata } from "next";
import Link from "next/link";
import { LuArrowLeft } from "react-icons/lu";
import { Suspense } from "react";
import { CaseDetailView, CaseDetailSkeleton } from "@/components/cases/CaseDetailView";
import { EscNavigator } from "@/components/cases/EscNavigator";
import { CaseSolvingTech } from "@/components/briefing/CaseSolvingTech";
import { CaseFiltersForm } from "@/components/cases/CaseFilters";
import { CaseList, CaseListSkeleton } from "@/components/cases/CaseList";
import { RoomHeader } from "@/components/room/RoomHeader";
import { HomeMobileHeader } from "@/components/home/HomeContent";
import { HomeLangProvider } from "@/components/home/HomeLangContext";
import { AccountLink } from "@/components/home/AccountLink";
import { AccountLinkSkeleton } from "@/components/home/HomeSkeletons";
import { RoomEntrance } from "@/components/room/RoomEntrance";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { hasActiveFilters, parseCaseFilters } from "@/lib/cases/filters";
import { getCase } from "@/lib/cases/api";

export const metadata: Metadata = {
  title: "사건방",
  description: "국내외 미제·주요 사건을 나라와 유형별 책장으로 정리했습니다. 사건 개요, 타임라인, 판결, 생각해볼 점을 볼 수 있습니다.",
  alternates: { canonical: "/cases" },
};

/** 사건 파일 풀스크린 뷰 — 캐비닛을 완전히 대체 */
async function CaseFileScreen({ slug, closeHref }: { slug: string; closeHref: string }) {
  // 상단 바 제목 (Next.js가 CaseDetailView와 fetch를 deduplicate함)
  let title = "";
  try {
    const data = await getCase(slug);
    title = data?.title ?? "";
  } catch {
    // 제목 없이 진행
  }

  return (
    <div
      className="flex-1 case-modal-outer case-file-screen"
      style={{
        background: "var(--background)",
        height: "100dvh",
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "0 0 4rem",
      }}
    >
      {/* Esc 키 → 캐비닛 복귀 */}
      <EscNavigator closeHref={closeHref} />

      {/* 모바일 로고 헤더 (md 이상에서 숨김, HelpBar가 대신 뜸) */}
      <div className="w-full px-6 pt-6 md:hidden">
        <MobileSiteHeader />
      </div>

      <div className="case-desktop-logo hidden md:block"><HomeLogo /></div>

      {/* 상단 sticky 바 — 뒤로가기 버튼 */}
      <div
        className="case-file-topbar"
        style={{
          position: "sticky",
          top: 0,
          zIndex: 20,
          width: "100%",
          background: "var(--background)",
          borderBottom: "1px solid var(--line)",
          padding: "0.75rem 1rem",
          display: "flex",
          alignItems: "center",
        }}
      >
        <Link
          href={closeHref}
          style={{
            flexShrink: 0,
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
          }}
        >
          <LuArrowLeft aria-hidden="true" style={{ width: "11px", height: "11px", flexShrink: 0 }} />
          캐비닛으로
        </Link>
      </div>

      {/* 카드 래퍼 — 모바일: 꽉 채움, 데스크톱: maxWidth + 패딩 */}
      <div className="case-file-card-wrapper" style={{ width: "100%" }}>
        {/* 카드 — 낮/밤 CSS 변수 자동 대응 */}
        <div
          className="case-file-card"
          style={{
            width: "100%",
            background: "var(--surface)",
            color: "var(--foreground)",
            borderRadius: "10px",
            border: "1px solid var(--line)",
            boxShadow: "0 4px 24px rgb(0 0 0 / 0.12)",
            position: "relative",
          }}
        >

          <div className="case-card-content" style={{ padding: "36px 24px 30px" }}>
            <Suspense fallback={<CaseDetailSkeleton />}>
              <CaseDetailView slug={slug} />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CasesPage({ searchParams }: PageProps<"/cases">) {
  return (
    <Suspense fallback={<CaseListSkeleton />}>
      {searchParams.then((sp) => {
        const filters = parseCaseFilters(sp);
        const file = Array.isArray(sp.file) ? sp.file[0] : sp.file;
        const closeParams = new URLSearchParams();
        for (const [key, value] of Object.entries(sp)) {
          if (key === "file" || value === undefined) continue;
          for (const item of Array.isArray(value) ? value : [value]) closeParams.append(key, item);
        }
        const closeHref = `/cases${closeParams.size ? `?${closeParams}` : ""}`;

        // 파일이 선택된 경우 — 캐비닛 없이 풀스크린으로 대체
        if (file) {
          return <CaseFileScreen slug={file} closeHref={closeHref} />;
        }

        // 기본 캐비닛 목록
        return (
          <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-6 md:py-16">
            <HomeLangProvider>
              <HomeMobileHeader accountLink={<Suspense fallback={<AccountLinkSkeleton />}><AccountLink /></Suspense>} />
            </HomeLangProvider>
            <RoomEntrance>
              <RoomHeader slug="cases" />
              <section className="mt-8">
                <CaseFiltersForm filters={filters} />
              </section>
              {!hasActiveFilters(filters) && (
                <section className="mt-6">
                  <Suspense fallback={<div aria-hidden className="h-[4.25rem] rounded-xl border border-line bg-surface" />}>
                    <CaseSolvingTech />
                  </Suspense>
                </section>
              )}
              <section className="mt-10">
                <Suspense key={JSON.stringify(filters)} fallback={<CaseListSkeleton />}>
                  <CaseList filters={filters} />
                </Suspense>
              </section>
            </RoomEntrance>
          </main>
        );
      })}
    </Suspense>
  );
}
