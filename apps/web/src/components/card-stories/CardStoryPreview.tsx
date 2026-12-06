import Link from "@/i18n/Link";
import { LuArrowRight } from "react-icons/lu";
import type { CardStory } from "@/lib/card-stories";

export function CardStoryPreview({ story, compact = false, isNew = false, en = false }: { story: CardStory; compact?: boolean; isNew?: boolean; en?: boolean }) {
  return <Link href={`/changes/cards/${story.id}`} className={`group flex min-w-0 items-center gap-4 rounded-2xl border border-line bg-surface p-3 text-foreground transition hover:border-jade/60 ${compact ? "sm:p-4" : "sm:gap-6 sm:p-5"}`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={story.slides[0]?.url} alt="" className={`aspect-[4/5] shrink-0 rounded-lg object-cover ${compact ? "w-20 sm:w-24" : "w-24 sm:w-32"}`} />
    <div className="min-w-0"><p className="text-xs font-semibold text-jade-ink">{en ? (isNew ? "New from Baramong" : "Baramong's Did you know? · Card story") : isNew ? "바라몽의 새 이야기" : "바라몽의 알고 계셨나요? · 카드뉴스"}</p><h3 className="mt-2 break-keep text-lg font-bold leading-snug">{story.title}</h3><p className="mt-2 break-keep text-sm leading-6 text-muted">{story.summary}</p><span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-jade-ink">{en ? "View the card story" : "카드뉴스 보기"} <LuArrowRight aria-hidden className="size-4" /></span></div>
  </Link>;
}
