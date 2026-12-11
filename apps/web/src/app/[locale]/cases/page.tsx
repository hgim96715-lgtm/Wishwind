import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/metadata";
import { localizePath } from "@/i18n/config";
import { Suspense } from "react";
import { CaseDetailView, CaseDetailSkeleton } from "@/components/cases/CaseDetailView";
import { CaseFiltersForm } from "@/components/cases/CaseFilters";
import { CaseList, CaseListSkeleton } from "@/components/cases/CaseList";
import { CasesHero } from "@/components/cases/CasesHero";
import { CaseSheet } from "@/components/cases/CaseSheet";
import { CaseFileGate } from "@/components/cases/CaseFileGate";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { hasActiveFilters, parseCaseFilters } from "@/lib/cases/filters";
import { getCase } from "@/lib/cases/api";

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getT();
  return pageMeta(locale, "/cases", { title: t.rooms.cases.title, description: t.rooms.cases.meta });
}

/**
 * 사건 파일: 사건 벽 위에 펼쳐지는 서류철.
 * 데스크톱은 오른쪽에서 열리는 넓은 서류철(왼쪽 어두운 바탕을 누르면 닫힘), 휴대폰은 화면 전체를 덮음
 */
async function CaseFileTitle({ slug }: { slug: string }) {
  try {
    const { locale } = await getT();
    return (await getCase(slug, locale))?.title ?? "";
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

export default async function CasesPage({ searchParams }: PageProps<"/[locale]/cases">) {
  const { t, locale } = await getT();
  return (
    <Suspense fallback={<CaseListSkeleton label={t.cases.listLoading} />}>
      {searchParams.then((sp) => {
        const filters = parseCaseFilters(sp);
        const file = Array.isArray(sp.file) ? sp.file[0] : sp.file;
        const closeParams = new URLSearchParams();
        for (const [key, value] of Object.entries(sp)) {
          if (key === "file" || value === undefined) continue;
          for (const item of Array.isArray(value) ? value : [value]) closeParams.append(key, item);
        }
        const closeHref = localizePath(`/cases${closeParams.size ? `?${closeParams}` : ""}`, locale);

        return (
          <div className="home-scene flex flex-1 flex-col">
            <main className="relative mx-auto w-full max-w-5xl flex-1 px-6 pb-24">
              <MobileSiteHeader overlay />
              <CasesHero />
              <section className="relative z-10 -mt-6">
                <CaseFiltersForm filters={filters} />
              </section>
              <section className="mt-16 md:mt-20">
                <Suspense key={JSON.stringify(filters)} fallback={<CaseListSkeleton filtered={hasActiveFilters(filters)} label={t.cases.listLoading} />}>
                  <CaseList filters={filters} />
                </Suspense>
              </section>
            </main>
            {file && <CaseFileGate key={file} slug={file}><CaseFileOverlay slug={file} closeHref={closeHref} /></CaseFileGate>}
          </div>
        );
      })}
    </Suspense>
  );
}
