"use client";

import { useState } from "react";
import { LuChevronDown } from "react-icons/lu";
import { useLocale } from "@/i18n/client";

/** 목록 아래 '더 보기/접기'. 펼친 뒤에도 버튼이 목록 끝에 있어 바로 접을 수 있음 */
export function MoreToggle({ count, children }: { count: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const en = useLocale() === "en";
  return (
    <>
      {open && children}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-center gap-1.5 border-t border-line px-6 py-4 text-sm font-semibold text-muted transition-colors hover:bg-background/50 hover:text-foreground"
      >
        {open ? (en ? "Show less" : "접기") : en ? `Show ${count} more` : `소식 ${count}건 더 보기`}
        <LuChevronDown aria-hidden className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
    </>
  );
}
