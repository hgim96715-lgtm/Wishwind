import Link from "next/link";
import { LinkArrow } from "@/components/common/LinkArrow";
import { CHANGE_KIND_LABEL } from "@/lib/cases/changes";
import type { CaseChange } from "@/lib/cases/types";

/** 사건 개요 아래 '이 사건 뒤에 바뀐 것': 사건을 계기로 생긴 법·기념일·제도 */
export function CaseChanges({ items, caseSlug }: { items: CaseChange[]; caseSlug: string }) {
  if (items.length === 0) return null;
  return (
    <section aria-label="이 사건 뒤에 바뀐 것" className="rounded-xl border border-jade/30 bg-jade/10 p-4">
      <h3 className="text-sm font-semibold text-jade-ink">이 사건 뒤에 바뀐 것</h3>
      <ul className="mt-3 space-y-3">
        {items.map((c) => (
          <li key={c.id} className="text-sm leading-6">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="rounded-full bg-jade/15 px-2 py-0.5 text-xs font-medium text-jade-ink">{CHANGE_KIND_LABEL[c.kind]}</span>
              <span className="font-semibold">{c.name}</span>
              {c.year && <span className="text-xs text-subtle">{c.year}년</span>}
            </div>
          </li>
        ))}
      </ul>
      <Link href={`/changes?case=${encodeURIComponent(caseSlug)}#case-changes`} className="mt-3 inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-jade-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jade">이 사건이 바꾼 것 자세히 보기 <LinkArrow /></Link>
    </section>
  );
}
