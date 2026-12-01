import Link from "next/link";
import { CHANGE_KIND_LABEL, getTodayChange } from "@/lib/cases/changes";

/**
 * 홈 대표 카드: 기념일이 있는 날은 오늘의 기념일, 없는 날은 날짜 기준 공개 사건 순환
 */
export async function DidYouKnow() {
  const picked = await getTodayChange();
  if (!picked) return null;
  const { item, isToday } = picked;

  return (
    <section aria-label="알고 계셨나요?" className="mb-6">
      {/* 섹션 헤더 */}
      <div className="mb-3 flex items-start justify-between gap-2">
        <h2 className="flex min-w-0 items-start gap-1.5 text-sm font-semibold sm:text-base">
          <span className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full bg-jade-ink-soft" aria-hidden />
          <span className="min-w-0 [overflow-wrap:anywhere]">{isToday ? "오늘은" : "알고 계셨나요?"} · 사건이 바꾼 것들</span>
        </h2>
        <Link href="/changes" className="shrink-0 whitespace-nowrap text-xs text-muted transition-colors hover:text-foreground">
          모두 보기 →
        </Link>
      </div>

      {/* 다크 틸 카드 */}
      <div className="rounded-xl border border-jade/30 bg-jade/10 px-4 py-4 [&:has(details[open])_.change-preview]:hidden sm:px-5 sm:py-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-jade/15 px-2.5 py-1 font-semibold text-jade-ink">{item.kind === "DAY" ? "기억하는 날" : CHANGE_KIND_LABEL[item.kind]}</span>
          {item.year && <span className="text-muted">{item.year}년</span>}
        </div>
        <h3 className="mt-3 text-base font-bold leading-snug [overflow-wrap:anywhere]">{item.name}</h3>
        <p className="mt-1.5 text-xs leading-5 text-muted [overflow-wrap:anywhere]">관련 사건 · {item.case.title}</p>
        <p className="change-preview mt-2 line-clamp-3 text-sm leading-6 text-muted [overflow-wrap:anywhere]">{item.description}</p>
        <details className="group mt-1 text-sm">
          <summary className="cursor-pointer py-1 text-xs font-medium text-jade-ink underline-offset-2 hover:underline">설명과 출처 보기</summary>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-muted [overflow-wrap:anywhere]">{item.description}</p>
          <a href={item.sourceUrl} target="_blank" rel="noreferrer noopener" className="mt-2 inline-block break-words text-xs leading-5 text-muted underline underline-offset-2 hover:text-foreground">출처: {item.sourceTitle} ↗</a>
        </details>
        <div className="mt-3">
          <Link
            href={`/cases/${item.case.slug}`}
            className="inline-flex items-center gap-1 rounded-md bg-jade-deep px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-80"
          >
            사건 보기 →
          </Link>
        </div>
      </div>
    </section>
  );
}
