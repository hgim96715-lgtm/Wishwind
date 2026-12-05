import type { Metadata } from "next";
import { Suspense } from "react";
import { CaseDetailView, CaseDetailSkeleton } from "@/components/cases/CaseDetailView";
import { CaseFiltersForm } from "@/components/cases/CaseFilters";
import { CaseList, CaseListSkeleton } from "@/components/cases/CaseList";
import { CasesHero } from "@/components/cases/CasesHero";
import { CaseSheet } from "@/components/cases/CaseSheet";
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
async function CaseFileTitle({ slug }: { slug: string }) {
  try {
    return (await getCase(slug))?.title ?? "";
  } catch {
    return "";
  }
}

function CaseFileOverlay({ slug, closeHref }: { slug: string; closeHref: string }) {
  return (
    <CaseSheet mode="drawer" closeHref={closeHref} titleContent={<Suspense fallback={null}><CaseFileTitle slug={slug} /></Suspense>}>
      <Suspense fallback={<CaseDetailSkeleton />}>
        <CaseDetailView slug={slug} />
      </Suspense>
    </CaseSheet>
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

        return (
          <div className="home-scene flex flex-1 flex-col">
            <main className="relative mx-auto w-full max-w-5xl flex-1 px-6 pb-24">
              <MobileSiteHeader overlay />
              <CasesHero />
              <section className="relative z-10 -mt-6">
                <CaseFiltersForm filters={filters} />
              </section>
              <section className="mt-16 md:mt-20">
                <Suspense key={JSON.stringify(filters)} fallback={<CaseListSkeleton filtered={hasActiveFilters(filters)} />}>
                  <CaseList filters={filters} />
                </Suspense>
              </section>
            </main>
            {file && <CaseFileOverlay key={file} slug={file} closeHref={closeHref} />}
          </div>
        );
      })}
    </Suspense>
  );
}
