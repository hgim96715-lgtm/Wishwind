"use client";

import { useLinkStatus } from "next/link";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { LuFolderOpen, LuX } from "react-icons/lu";
import { CaseDetailSkeleton } from "@/components/cases/CaseDetailSkeleton";
import { sheetPending } from "@/components/cases/sheet-pending";

/**
 * 서류철 링크 안에 넣어 두면, 누르는 순간(서버에서 사건 파일을 받아 오는 동안) 빈 시트를 바로 띄움.
 * 진짜 시트가 도착하면 이 임시 시트는 사라지고 같은 자리에서 이어짐 (BottomSheet가 sheetPending을 보고 애니메이션 생략)
 */
export function SheetPending() {
  const { pending } = useLinkStatus();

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
    <div className="home-scene fixed inset-x-0 top-0 z-[70] h-lvh overflow-y-auto bg-background sm:bg-transparent" role="status" aria-label="사건 파일을 여는 중">
      <div aria-hidden className="fixed inset-0 hidden bg-[#2b2218]/45 backdrop-blur-[2px] sm:block" />
      <div className="relative mx-auto min-h-full w-full bg-background sm:my-8 sm:min-h-0 sm:w-[min(52rem,92vw)] sm:rounded-3xl">
        <div className="flex h-[3.75rem] items-center gap-3 border-b border-line px-5 sm:px-10">
          <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-surface px-3.5 text-sm font-semibold text-muted">
            <LuFolderOpen aria-hidden className="size-4" />
            사건 파일을 펼치는 중
          </span>
          <LuX aria-hidden className="ml-auto size-5 text-subtle" />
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
