import Link from "next/link";
import { Suspense } from "react";
import {
  CaseDetailSkeleton,
  CaseDetailView,
} from "@/components/cases/CaseDetailView";

/**
 * Next 16.4.6 개발 서버에서 가로채기 경로의 params에 "(.)" 표시가 붙어 오는 문제가 있음
 * (예: "(.)(.)seohyeon-station-attack") → API가 404를 돌려 기본 404 화면이 뜸.
 * slug는 영문 소문자·숫자·하이픈만 쓰므로 앞에 붙은 표시만 걷어 냄
 */
function stripInterceptionMarker(slug: string) {
  let value = slug;
  try {
    value = decodeURIComponent(slug);
  } catch {
    // 잘못된 % 인코딩이면 그대로 둠 → API가 404로 답함
  }
  return value.replace(/^(\((\.{1,3}|\.\.\)\(\.\.)\))+/, "");
}

/**
 * /cases 안에서 서류철을 눌러 /cases/[slug]로 이동할 때(소프트 내비게이션)만 이 페이지가 가로채서 보여줌.
 * 주소를 직접 열거나 새로고침하면 가로채지 않고 app/cases/[slug]/page.tsx 전체 페이지가 뜸.
 */
export default function CaseSheetPage({ params }: PageProps<"/cases/[slug]">) {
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
          href="/cases"
          aria-label="캐비닛으로 돌아가기"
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
          <span aria-hidden style={{ position: "absolute", top: "14px", left: "24px", width: "52px", height: "18px", background: "rgba(200,180,130,0.55)", borderRadius: "2px", transform: "rotate(-3deg)", display: "block", boxShadow: "0 1px 3px rgba(0,0,0,0.2)", zIndex: 1 }} />
          <span aria-hidden style={{ position: "absolute", top: "12px", right: "72px", width: "48px", height: "18px", background: "rgba(200,180,130,0.55)", borderRadius: "2px", transform: "rotate(2.5deg)", display: "block", boxShadow: "0 1px 3px rgba(0,0,0,0.2)", zIndex: 1 }} />
          <div style={{ padding: "36px 40px 30px" }}>
            <Suspense fallback={<CaseDetailSkeleton />}>
              {params.then(({ slug }) => (
                <CaseDetailView slug={stripInterceptionMarker(slug)} />
              ))}
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
