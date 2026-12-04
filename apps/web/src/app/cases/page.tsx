import type { Metadata } from "next";
import Link from "next/link";
import { LuArrowLeft, LuX } from "react-icons/lu";
import { Suspense } from "react";
import { CaseDetailView, CaseDetailSkeleton } from "@/components/cases/CaseDetailView";
import { EscNavigator } from "@/components/cases/EscNavigator";
import { CaseSolvingTech } from "@/components/briefing/CaseSolvingTech";
import { CaseFiltersForm } from "@/components/cases/CaseFilters";
import { CaseList, CaseListSkeleton } from "@/components/cases/CaseList";
import { CasesHero } from "@/components/cases/CasesHero";
import { ScrollLock } from "@/components/cases/ScrollLock";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { hasActiveFilters, parseCaseFilters } from "@/lib/cases/filters";
import { getCase } from "@/lib/cases/api";

export const metadata: Metadata = {
  title: "사건방",
  description: "국내외 미제·주요 사건을 나라와 유형별 책장으로 정리했습니다. 사건 개요, 타임라인, 판결, 생각해볼 점을 볼 수 있습니다.",
  alternates: { canonical: "/cases" },
};

/**
 * 사건 파일: 사건 벽 위에 펼쳐지는 서류철.
 * 데스크톱은 오른쪽에서 열리는 넓은 서류철(왼쪽 어두운 바탕을 누르면 닫힘), 휴대폰은 화면 전체를 덮음
 */
async function CaseFileOverlay({ slug, closeHref }: { slug: string; closeHref: string }) {
  let title = "";
  try {
    title = (await getCase(slug))?.title ?? "";
  } catch {
    // 제목 없이 진행
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto sm:overflow-hidden" role="dialog" aria-modal="true" aria-label={title ? `${title} 사건 파일` : "사건 파일"}>
      <ScrollLock />
      <EscNavigator closeHref={closeHref} />
      <Link href={closeHref} scroll={false} aria-label="사건 파일 닫기" className="absolute inset-0 hidden bg-[#070a16]/65 backdrop-blur-[3px] sm:block" />
      <div
        className="case-file-screen relative ml-auto w-full sm:w-[min(52rem,94vw)] sm:shadow-[-24px_0_60px_rgb(0_0_0/0.35)]"
        style={{ background: "var(--background)", display: "flex", flexDirection: "column", alignItems: "center", padding: "0 0 4rem" }}
      >
        <div className="case-file-topbar sticky top-0 z-20 flex w-full items-center gap-3 border-b border-line px-4 py-3 sm:px-6" style={{ background: "var(--background)" }}>
          <Link href={closeHref} scroll={false} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-surface px-3.5 text-sm font-semibold transition-colors hover:bg-foreground hover:text-background">
            <LuArrowLeft aria-hidden className="size-4" />
            사건 벽으로
          </Link>
          <span className="case-topbar-title min-w-0 flex-1 truncate text-sm font-semibold">{title}</span>
          <Link href={closeHref} scroll={false} aria-label="닫기" className="ml-auto hidden size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground sm:inline-flex">
            <LuX aria-hidden className="size-5" />
          </Link>
        </div>

        <div className="case-file-card-wrapper" style={{ width: "100%" }}>
          <div className="case-file-card relative w-full rounded-2xl bg-surface" style={{ color: "var(--foreground)" }}>
            <div className="case-card-content" style={{ padding: "36px 24px 30px" }}>
              <Suspense fallback={<CaseDetailSkeleton />}>
                <CaseDetailView slug={slug} />
              </Suspense>
            </div>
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

        const filtered = hasActiveFilters(filters);
        return (
          <div className="home-scene flex flex-1 flex-col">
            <main className="relative mx-auto w-full max-w-5xl flex-1 px-6 pb-24">
              <MobileSiteHeader overlay />
              <CasesHero />
              <section className="relative z-10 -mt-6">
                <CaseFiltersForm filters={filters} />
              </section>
              <section className="mt-16 md:mt-20">
                <Suspense key={JSON.stringify(filters)} fallback={<CaseListSkeleton />}>
                  <CaseList filters={filters} />
                </Suspense>
              </section>
              {!filtered && (
                <section className="mt-24">
                  <Suspense fallback={<div aria-hidden className="h-[4.25rem] rounded-2xl bg-surface" />}>
                    <CaseSolvingTech />
                  </Suspense>
                </section>
              )}
            </main>
            {file && <CaseFileOverlay slug={file} closeHref={closeHref} />}
          </div>
        );
      })}
    </Suspense>
  );
}
