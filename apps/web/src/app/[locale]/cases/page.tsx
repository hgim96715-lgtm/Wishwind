import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/metadata";
import { localizePath } from "@/i18n/config";
import { Suspense } from "react";
import { CaseDetailView, CaseDetailSkeleton } from "@/components/cases/CaseDetailView";
import { CaseFiltersForm } from "@/components/cases/CaseFilters";
import { CaseList, CaseListSkeleton } from "@/components/cases/CaseList";
import { CaseSheet } from "@/components/cases/CaseSheet";
import { CaseFileGate } from "@/components/cases/CaseFileGate";
import { PageHero, PageShell } from "@/components/v2/PageShell";
import { hasActiveFilters, parseCaseFilters } from "@/lib/cases/filters";
import { getCase } from "@/lib/cases/api";

export async function generateMetadata({ searchParams }: PageProps<"/[locale]/cases">): Promise<Metadata> {
  const { t, locale } = await getT();
  const meta = pageMeta(locale, "/cases", { title: t.rooms.cases.title, description: t.rooms.cases.meta });
  const sp = await searchParams;
  const file = Array.isArray(sp.file) ? sp.file[0] : sp.file;
  // 서류철을 연 주소(?file=)는 그 사건의 정식 주소를 대표 주소로 알림
  if (file && /^[^/?#\\]{1,200}$/.test(file)) {
    const path = `/cases/${encodeURIComponent(file)}`;
    return {
      ...meta,
      alternates: {
        canonical: localizePath(path, locale),
        languages: { ko: localizePath(path, "ko"), en: localizePath(path, "en"), "x-default": localizePath(path, "ko") },
      },
    };
  }
  return meta;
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
  const frame = (filters: ReturnType<typeof parseCaseFilters>, body: React.ReactNode) => (
    <PageShell room="cases">
      <PageHero room="cases" eyebrow="Case Archive" title={t.rooms.cases.title} lede={t.rooms.cases.description} character="cases" loading />
      <section className="pv2-search relative z-10">
        <CaseFiltersForm filters={filters} />
      </section>
      <section className="pv2-section">{body}</section>
    </PageShell>
  );
  return (
    <Suspense fallback={frame({}, <CaseListSkeleton label={t.cases.listLoading} />)}>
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
          <PageShell room="cases">
            <PageHero room="cases" eyebrow="Case Archive" title={t.rooms.cases.title} lede={t.rooms.cases.description} character="cases" />
            <section className="pv2-search relative z-10">
              <CaseFiltersForm filters={filters} />
            </section>
            <section className="pv2-section">
              <Suspense key={JSON.stringify(filters)} fallback={<CaseListSkeleton filtered={hasActiveFilters(filters)} label={t.cases.listLoading} />}>
                <CaseList filters={filters} />
              </Suspense>
            </section>
            {file && <CaseFileGate key={file} slug={file}><CaseFileOverlay slug={file} closeHref={closeHref} /></CaseFileGate>}
          </PageShell>
        );
      })}
    </Suspense>
  );
}
