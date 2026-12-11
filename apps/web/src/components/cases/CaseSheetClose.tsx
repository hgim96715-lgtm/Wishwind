"use client";

import { useLocale } from "@/i18n/client";
import { localizePath } from "@/i18n/config";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * 서류철 닫기. 가로채기 경로(/cases/[slug]를 사건 기록실 위에 띄운 경우)는 주소만 바꾸면
 * 겹친 서류철이 남아 있으므로 뒤로 가기로 닫음. 주소로 바로 들어와 돌아갈 곳이 없으면 목록으로 이동
 */
export function useCloseSheet(rawHref: string, back: boolean) {
  const router = useRouter();
  const href = localizePath(rawHref, useLocale());
  return () => {
    // 목록을 서버에서 다시 받아 오는 동안 기다리지 않도록 서류철을 바로 숨기고 스크롤을 풀어 줌
    document.querySelectorAll<HTMLElement>("[data-case-sheet]").forEach((el) => { el.hidden = true; });
    document.documentElement.style.overflow = "";
    if (back && window.history.length > 1) router.back();
    else if (new URLSearchParams(window.location.search).has("file")) {
      // 사건 기록실 위 서류철(?file=)은 서버 응답을 기다리지 않고 주소에서 file을 바로 지움.
      // (router.push는 목록을 다시 받아 온 뒤에야 주소를 바꿔서, 그 사이 또는 실패 시 &file=이 남아 있었음)
      // Next가 기록 변경을 라우터에 반영하므로 CaseFileGate가 서류철을 내림
      window.history.pushState(null, "", href);
    }
    else router.push(href, { scroll: false });
  };
}

export function CaseSheetClose({ href, back = false, className, label, children }: { href: string; back?: boolean; className?: string; label?: string; children: React.ReactNode }) {
  const close = useCloseSheet(href, back);
  return (
    <button type="button" onClick={close} aria-label={label} className={className}>
      {children}
    </button>
  );
}

/** Esc 키로 닫기 */
export function CaseSheetEsc({ href, back = false }: { href: string; back?: boolean }) {
  const close = useCloseSheet(href, back);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return null;
}
