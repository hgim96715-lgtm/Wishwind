"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * 서류철 닫기. 가로채기 경로(/cases/[slug]를 사건방 위에 띄운 경우)는 주소만 바꾸면
 * 겹친 서류철이 남아 있으므로 뒤로 가기로 닫음. 주소로 바로 들어와 돌아갈 곳이 없으면 목록으로 이동
 */
export function useCloseSheet(href: string, back: boolean) {
  const router = useRouter();
  return () => {
    if (back && window.history.length > 1) router.back();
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
