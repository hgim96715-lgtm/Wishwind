"use client";

import { useLinkStatus } from "next/link";
import { useContext, useEffect } from "react";
import { createPortal } from "react-dom";
import { LuLoaderCircle } from "react-icons/lu";
import { CaseDetailSkeleton } from "@/components/cases/CaseDetailSkeleton";
import { CaseFileLinkPending } from "@/components/cases/file-link-pending";
import { sheetPending } from "@/components/cases/sheet-pending";
import { useT } from "@/i18n/client";

/**
 * 서류철 링크 안에 넣어 두면, 누르는 순간(서버에서 사건 파일을 받아 오는 동안) 빈 시트를 바로 띄움.
 * 진짜 시트가 도착하면 이 임시 시트는 사라지고 같은 자리에서 이어짐 (BottomSheet가 sheetPending을 보고 애니메이션 생략)
 */
export function SheetPending({ title }: { title?: string }) {
  const linkPending = useLinkStatus().pending;
  const filePending = useContext(CaseFileLinkPending);
  const pending = linkPending || filePending;
  const { t } = useT();

  useEffect(() => {
    if (!pending) return;
    sheetPending.active = true;
    // 진짜 시트가 뜨지 않는 경우(오류·취소)를 대비해 잠시 뒤 해제
    return () => {
      setTimeout(() => {
        sheetPending.active = false;
      }, 0);
    };
  }, [pending]);

  if (!pending || typeof document === "undefined") return null;

  return (
    <>
      {/* 서류철 링크가 CSS(has)로 '눌린 상태'를 알아보게 하는 표시 */}
      <span hidden data-pending />
      {createPortal(
    // 진짜 서류철과 같은 자리·모양으로 바로 띄움 (아래에서 올라오는 움직임 없음)
    <div className="hv2-tokens cs2 cs2--pending fixed inset-x-0 top-0 z-[90] h-dvh overflow-y-auto bg-background sm:bg-transparent" role="status" aria-label={t.cases.opening}>
      <div aria-hidden className="cs2-backdrop fixed inset-0 hidden sm:block" />
      <div className="cs2-paper relative mx-auto min-h-full w-full bg-background pb-[env(safe-area-inset-bottom)] sm:my-8 sm:min-h-0 sm:w-[min(52rem,92vw)] sm:rounded-3xl sm:shadow-[0_30px_80px_-20px_rgb(0_0_0/0.45)]">
        <div data-sheet-bar className="sticky top-0 z-30 flex h-[3.75rem] items-center gap-3 border-b border-line bg-background px-5 sm:rounded-t-3xl sm:px-10">
          <LuLoaderCircle aria-hidden className="size-4 shrink-0 motion-safe:animate-spin" />
          <span className="min-w-0 truncate text-sm font-semibold text-muted">{title ? t.cases.loadingTitle(title) : t.cases.loadingFile}</span>
        </div>
        <div className="px-5 pb-20 pt-8 sm:px-10">
          <CaseDetailSkeleton />
        </div>
      </div>
    </div>,
        document.body,
      )}
    </>
  );
}
