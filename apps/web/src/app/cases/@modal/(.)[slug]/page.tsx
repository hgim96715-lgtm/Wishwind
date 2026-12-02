import { HomeLogo } from "@/components/common/HomeLogo";
import Link from "next/link";
import { LuArrowLeft } from "react-icons/lu";
import { Suspense } from "react";
import {
  CaseDetailSkeleton,
  CaseDetailView,
} from "@/components/cases/CaseDetailView";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { EscNavigator } from "@/components/cases/EscNavigator";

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
      <EscNavigator closeHref="/cases" />

      <div className="w-full px-6 pt-6 md:hidden"><MobileSiteHeader /></div>
      <div className="case-desktop-logo hidden md:block"><HomeLogo /></div>

      {/* 상단 바 — 뒤로가기 */}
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
          href="/cases"
          aria-label="캐비닛으로 돌아가기"
          style={{
            flexShrink: 0,
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "13px",
            color: "var(--foreground)",
            background: "var(--surface)",
            border: "1px solid var(--line)",
            borderRadius: "999px",
            padding: "6px 16px",
            textDecoration: "none",
          }}
        >
          <LuArrowLeft aria-hidden="true" className="size-3.5 shrink-0" />
          캐비닛으로
        </Link>
      </div>

      <div className="case-file-card-wrapper" style={{ width: "100%" }}>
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
          <span aria-hidden style={{ position: "absolute", top: "14px", left: "24px", width: "52px", height: "18px", background: "var(--ink-faint)", opacity: 0.4, borderRadius: "2px", transform: "rotate(-3deg)", display: "block", zIndex: 1 }} />
          <span aria-hidden style={{ position: "absolute", top: "12px", right: "72px", width: "48px", height: "18px", background: "var(--ink-faint)", opacity: 0.4, borderRadius: "2px", transform: "rotate(2.5deg)", display: "block", zIndex: 1 }} />
          <div className="case-card-content" style={{ padding: "36px 24px 30px" }}>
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
