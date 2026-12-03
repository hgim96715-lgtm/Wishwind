
import { DidYouKnowHeading } from "@/components/home/DidYouKnowHeading";
import { LinkArrow } from "@/components/common/LinkArrow";
import Link from "next/link";

import { RelatedDescription } from "@/components/cases/RelatedDescription";
import { CHANGE_KIND_LABEL, getTodayChange } from "@/lib/cases/changes";
import { CardStoryPreview } from "@/components/card-stories/CardStoryPreview";
import { featuredCardStory } from "@/lib/card-stories";

/**
 * 홈 대표 카드: 기념일이 있는 날은 오늘의 기념일, 없는 날은 날짜 기준 공개 사건 순환
 */
export async function DidYouKnow() {
  const picked = await getTodayChange();
  const item = picked?.item;
  const story = await featuredCardStory();

  return (
    <section aria-label="알고 계셨나요?" className="mb-6">
      <DidYouKnowHeading isToday={false} />
      <div className={`grid gap-3 ${story && item ? "md:grid-cols-2" : ""}`}>
      {story && <CardStoryPreview story={story} />}
      {item && <article className="flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-jade-ink">사건이 바꾼 것들</span>
          <span aria-hidden className="text-subtle">·</span>
          <span className="rounded-full bg-jade/10 px-2.5 py-1 font-medium text-jade-ink">{item.kind === "DAY" ? "기억하는 날" : CHANGE_KIND_LABEL[item.kind]}</span>
          {item.year && <span className="text-muted">{item.year}년</span>}
        </div>
        <div className={`mt-4 ${story ? "" : "lg:grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-8"}`}>
          <div className="min-w-0">
            <h3 className="break-keep text-base font-bold leading-snug [overflow-wrap:anywhere] sm:text-lg">{item.name}</h3>
            <p className="mt-2 break-words text-xs leading-5 text-muted [overflow-wrap:anywhere]">관련 사건 · {item.case.title}</p>
          </div>
          <div className={`min-w-0 ${story ? "" : "lg:[&>div]:mt-0"}`}><RelatedDescription text={item.description} /></div>
        </div>
        <div className="mt-auto flex flex-wrap items-start gap-x-5 gap-y-1 pt-4">
          <Link href={`/cases/${item.case.slug}`} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-jade-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jade">사건 보기 <LinkArrow /></Link>
          <details className="text-xs">
            <summary className="inline-flex min-h-10 cursor-pointer items-center text-muted underline-offset-2 hover:text-foreground hover:underline">출처 보기</summary>
            <a href={item.sourceUrl} target="_blank" rel="noreferrer noopener" className="mt-1 block max-w-full break-words leading-5 text-muted underline underline-offset-2 hover:text-foreground">{item.sourceTitle} <LinkArrow direction="external" /></a>
          </details>
        </div>
      </article>}
      </div>
    </section>
  );
}
