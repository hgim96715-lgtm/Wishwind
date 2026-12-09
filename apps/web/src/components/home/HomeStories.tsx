import Link from "@/i18n/Link";
import { LinkArrow } from "@/components/common/LinkArrow";
import { RelatedDescription } from "@/components/cases/RelatedDescription";
import type { CardStory } from "@/lib/card-stories";

export interface HomeChange {
  kindLabel: string;
  year: number | null;
  name: string;
  description: string;
  sourceUrl: string;
  sourceTitle: string;
  caseSlug: string;
  caseTitle: string;
}

/** 카드뉴스 앞 장 세 장을 손에 쥔 카드처럼 겹쳐 둠. 마우스를 올리면 부채처럼 펼쳐짐 */
export function StoryFan({ story, className = "relative ml-14 mb-6 aspect-[4/5] w-36 shrink-0 sm:mb-0 sm:w-40 lg:w-44", compact = false }: { story: CardStory; className?: string; compact?: boolean }) {
  const slides = story.slides.slice(0, 3);
  const pose = compact ? [
    "z-30 rotate-0",
    "z-20 -rotate-[3deg] -translate-x-1",
    "z-10 -rotate-[6deg] -translate-x-2",
  ] : [
    "z-30 rotate-0 lg:group-hover:-translate-y-1",
    "z-20 -rotate-[5deg] -translate-x-2 lg:group-hover:-rotate-[12deg] lg:group-hover:-translate-x-7",
    "z-10 -rotate-[10deg] -translate-x-4 lg:group-hover:-rotate-[22deg] lg:group-hover:-translate-x-14",
  ];
  return (
    <div aria-hidden className={`isolate ${className}`}>
      {slides.map((s, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        // 이미지가 오기 전에도 모눈 종이 카드가 먼저 자리를 잡아, 한 장씩 튀어나오며 버벅여 보이지 않게 함
        <img
          key={s.url}
          src={s.url}
          alt=""
          width={600}
          height={750}
          decoding="async"
          className={`absolute inset-0 h-full w-full origin-bottom-right rounded-xl bg-[#f3ecdd] object-cover shadow-[0_14px_30px_-12px_rgb(8_12_30/0.55)] ring-1 ring-black/5 [background-image:linear-gradient(rgb(120_100_70/0.08)_1px,transparent_1px),linear-gradient(90deg,rgb(120_100_70/0.08)_1px,transparent_1px)] [background-size:12px_12px] transition-transform duration-500 ease-out motion-reduce:transition-none ${pose[i]}`}
        />
      ))}
    </div>
  );
}

/** 홈 '바라몽의 이야기': 왼쪽은 카드뉴스, 오른쪽은 사건이 남긴 변화 한 가지. 상자 없이 가는 선으로만 나눔 */
export function HomeStories({ story, isNewStory, change, en = false }: { story?: CardStory; isNewStory: boolean; change?: HomeChange; en?: boolean }) {
  return (
    <>
    {story && change && <p className="home-stories__hint">{en ? "Swipe to explore" : "옆으로 넘겨 보기"} <span aria-hidden>→</span></p>}
    <div className={`home-stories grid gap-10 ${story && change ? "lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-0" : ""}`}>
      {story && (
        <Link href={`/changes/cards/${story.id}`} className="home-story-feature group flex flex-col gap-6 outline-none lg:flex-row lg:items-center lg:gap-10 lg:pr-12">
          <span className="home-story-feature__label">WISHWIND · PAPER STORIES</span>
          <StoryFan story={story} compact className="relative aspect-[4/5] w-32 shrink-0 lg:w-44" />
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-jade-ink">{en ? (isNewStory ? "New card story" : "Card story") : isNewStory ? "새 카드뉴스" : "카드뉴스"}</span>
            <span className="mt-2 block font-display text-2xl font-extrabold leading-snug break-keep group-hover:text-brand-fg group-focus-visible:text-brand-fg">{story.title}</span>
            <span className="mt-3 block text-[0.9375rem] leading-7 text-muted break-keep">{story.summary}</span>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">
              {story.slides.length > 1 ? (en ? `Swipe through ${story.slides.length} cards` : `${story.slides.length}장 넘겨 보기`) : en ? "View the card story" : "카드뉴스 보기"} <LinkArrow />
            </span>
          </span>
        </Link>
      )}

      {change && (
        <article className={`home-change-feature min-w-0 ${story ? "lg:border-l lg:border-line lg:pl-12" : ""}`}>
          <span className="home-change-feature__label" aria-hidden>ARCHIVE / AFTER THE CASE</span>
          <p className="text-sm font-semibold text-brand-fg">{en ? "What cases changed" : "사건이 바꾼 것들"}</p>
          {change.year && (
            <p className="mt-2 font-display text-[clamp(2.75rem,8vw,4.25rem)] font-extrabold leading-none tracking-[-0.05em] tabular-nums text-foreground/90">
              {change.year}
            </p>
          )}
          <h3 className="mt-4 text-lg font-bold leading-snug break-keep">
            <span className="mr-2 inline-block rounded-md bg-surface px-1.5 py-0.5 align-[0.1em] text-xs font-semibold text-muted">{change.kindLabel}</span>
            {change.name}
          </h3>
          <p className="mt-2 text-sm text-muted break-keep">
            {en && "It came out of "}
            <Link href={`/cases/${change.caseSlug}`} className="font-semibold text-jade-ink hover:text-foreground">
              {change.caseTitle}
            </Link>
            {en ? "." : "에서 비롯됐어요."}
          </p>
          <div className="mt-1">
            <RelatedDescription text={change.description} />
          </div>
          <a
            href={change.sourceUrl}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={en ? `View source: ${change.sourceTitle} (opens in a new tab)` : `${change.sourceTitle} 출처 보기 (새 창)`}
            className="mt-4 inline-flex items-center gap-1 text-xs text-subtle hover:text-foreground"
          >
            {en ? "Source:" : "출처"} {change.sourceTitle} <LinkArrow direction="external" />
          </a>
          <div className="mt-5">
            <Link href="/changes#case-changes" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-jade-ink hover:text-foreground">
              {en ? "See all changes" : "사건이 바꾼 것들 전체 보기"} <LinkArrow />
            </Link>
          </div>
        </article>
      )}
    </div>
    </>
  );
}
