import Link from "@/i18n/Link";
import { LuArrowRight } from "react-icons/lu";
import { CHANGE_KIND_LABEL, CHANGE_KIND_LABEL_EN } from "@/lib/cases/change-labels";
import type { Locale } from "@/i18n/config";
import type { CaseChange } from "@/lib/cases/types";

/** 사건 파일 맨 끝 '이 사건이 바꾼 것' 카드: 사건 → 법·제도·기념일로 이어지는 점선 */
export function CaseChanges({ items, caseSlug, locale = "ko", flat = false }: { items: CaseChange[]; caseSlug: string; locale?: Locale; flat?: boolean }) {
  if (items.length === 0) return null;
  const en = locale === "en";
  const title = en ? "What this case changed" : "이 사건이 바꾼 것";
  return (
    <section aria-labelledby={flat ? undefined : "case-changed-title"} aria-label={flat ? title : undefined} className={`case-changed${flat ? " case-changed--flat" : ""}`}>
      {!flat && <p className="case-changed__eyebrow">What changed</p>}
      {!flat && <h2 id="case-changed-title" className="case-changed__title">{title}</h2>}
      <ol className="case-changed__list">
        {items.map((c) => (
          <li key={c.id} className="case-changed__item">
            <span className="case-changed__kind">{(en ? CHANGE_KIND_LABEL_EN : CHANGE_KIND_LABEL)[c.kind]}</span>
            <span className="case-changed__name">{c.name}</span>
            {c.year && <span className="case-changed__year">{en ? c.year : `${c.year}년`}</span>}
            {flat && c.description && <span className="case-changed__desc">{c.description}</span>}
          </li>
        ))}
      </ol>
      <Link href={`/changes?case=${encodeURIComponent(caseSlug)}#case-changes`} className="case-changed__go">
        {en ? "See the full story of what changed" : "바뀐 것들 자세히 보기"} <LuArrowRight aria-hidden />
      </Link>
    </section>
  );
}
