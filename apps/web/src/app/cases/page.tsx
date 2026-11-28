import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CaseDetailView, CaseDetailSkeleton } from "@/components/cases/CaseDetailView";
import { CaseSolvingTech } from "@/components/briefing/CaseSolvingTech";
import { CaseFiltersForm } from "@/components/cases/CaseFilters";
import { CaseList, CaseListSkeleton } from "@/components/cases/CaseList";
import { RoomHeader } from "@/components/room/RoomHeader";
import { RoomEntrance } from "@/components/room/RoomEntrance";
import { hasActiveFilters, parseCaseFilters } from "@/lib/cases/filters";

export const metadata: Metadata = {
  title: "사건방",
  description: "국내외 미제·주요 사건을 나라와 유형별 책장으로 정리했습니다. 사건 개요, 타임라인, 판결, 생각해볼 점을 볼 수 있습니다.",
  alternates: { canonical: "/cases" },
};

/** 사건 파일 풀스크린 뷰 — 캐비닛을 완전히 대체 */
function CaseFileScreen({ slug, closeHref }: { slug: string; closeHref: string }) {
  return (
    <div
      className="flex-1"
      style={{
        background: "#1a1612",
        height: "100dvh",
        overflowY: "auto",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "2rem 1rem 4rem",
      }}
    >
      <div style={{ width: "100%", maxWidth: "760px", display: "flex", flexDirection: "column" }}>
        {/* 뒤로가기 버튼 — 카드 바깥(어두운 배경 위) */}
        <Link
          href={closeHref}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "13px",
            color: "#e4d9c6",
            background: "#2a241f",
            border: "1px solid #574c40",
            borderRadius: "999px",
            padding: "8px 18px",
            textDecoration: "none",
            alignSelf: "flex-start",
            marginBottom: "1.25rem",
          }}
        >
          ‹ 캐비닛으로
        </Link>

        {/* 카드 — 최대폭 제한 + 테두리 + 그림자. 인라인 CSS 변수로 라이트 모드 강제 */}
        <div
          data-theme="light"
          style={{
            width: "100%",
            background: "#efe9df",
            color: "var(--foreground)",
            borderRadius: "10px",
            boxShadow: "0 8px 48px rgba(0,0,0,0.6), 0 2px 8px rgba(0,0,0,0.3)",
            position: "relative",
            overflow: "hidden",
            /* CSS 변수 라이트 모드 값으로 강제 (다크 모드에서도 카드 내부는 항상 라이트) */
            ["--background" as string]: "#efe9df",
            ["--foreground" as string]: "#2f2c28",
            ["--surface" as string]: "#fbf7ef",
            ["--line" as string]: "#e0d7c8",
            ["--muted" as string]: "#6b655d",
            ["--subtle" as string]: "#9a9389",
            ["--brand-fg" as string]: "#c46a4b",
          }}
        >
          {/* 테이프 장식 */}
          <span aria-hidden style={{ position: "absolute", top: "14px", left: "24px", width: "52px", height: "18px", background: "rgba(200,180,130,0.55)", borderRadius: "2px", transform: "rotate(-3deg)", display: "block", boxShadow: "0 1px 3px rgba(0,0,0,0.2)", zIndex: 1 }} />
          <span aria-hidden style={{ position: "absolute", top: "12px", right: "72px", width: "48px", height: "18px", background: "rgba(200,180,130,0.55)", borderRadius: "2px", transform: "rotate(2.5deg)", display: "block", boxShadow: "0 1px 3px rgba(0,0,0,0.2)", zIndex: 1 }} />

          <div style={{ padding: "36px 40px 30px" }}>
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
          <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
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
