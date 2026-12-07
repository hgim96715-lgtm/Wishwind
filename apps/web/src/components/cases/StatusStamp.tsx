import { caseStamp } from "@/lib/cases/labels";
import type { CaseClosure, CaseStatus } from "@/lib/cases/types";
import type { Locale } from "@/i18n/config";

/** 사건 파일 위에 찍힌 도장 느낌의 상태 표시 */
export function StatusStamp({
  status,
  closure,
  locale = "ko",
  className = "",
}: {
  status: CaseStatus;
  closure?: CaseClosure | null;
  locale?: Locale;
  className?: string;
}) {
  const stamp = caseStamp({ status, closure }, locale);
  return (
    <span
      style={{ "--stamp": stamp.color } as React.CSSProperties}
      className={`inline-flex rotate-6 items-center rounded-md border-2 border-(--stamp)/55 px-2 py-0.5 font-mono text-[0.6875rem] font-bold tracking-[0.15em] text-(--stamp) ${className}`}
    >
      {stamp.label}
    </span>
  );
}

/** 개발 환경 미리보기에서 아직 검토가 끝나지 않은 사건에 찍는 도장 */
export function ReviewStamp({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex -rotate-6 items-center rounded-md border-2 border-[#b4483a]/70 bg-paper px-1.5 py-0.5 font-mono text-[0.625rem] font-bold whitespace-nowrap text-[#b4483a] ${className}`}
    >
      검토 필요
    </span>
  );
}
