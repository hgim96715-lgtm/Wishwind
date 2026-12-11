import type { IconType } from "react-icons";
import { FaInstagram } from "react-icons/fa";
import {
  LuBookOpen,
  LuArrowUpRight,
  LuClapperboard,
  LuFilm,
  LuLandmark,
  LuMic,
  LuMonitorPlay,
  LuTv,
  LuYoutube,
} from "react-icons/lu";
import { formatCaseDate } from "@/lib/cases/labels";
import { RelatedDescription } from "./RelatedDescription";
import "./case-paper.css";
import type { CaseDetail, RelatedContent, RelatedKind, SourceType } from "@/lib/cases/types";
import type { Locale } from "@/i18n/config";

const TEXT = {
  ko: {
    kind: { YOUTUBE: "유튜브", TV_PROGRAM: "방송", PODCAST: "팟캐스트", INSTAGRAM_REEL: "인스타그램 릴스", DOCUMENTARY: "다큐멘터리", MOVIE: "영화", SERIES: "시리즈", BOOK: "책" } as Partial<Record<RelatedKind, string>>,
    group: { DOCUMENTARY: "다큐", TV_PROGRAM: "방송", MOVIE: "영화·시리즈", YOUTUBE: "유튜브", PODCAST: "팟캐스트", BOOK: "책" } as Partial<Record<RelatedKind, string>>,
    empty: "아직 모아 둔 콘텐츠가 없습니다.",
    intro: "이 사건을 더 깊이 살펴볼 수 있는 영상과 자료를 모았습니다.",
    ours: "위시윈드가 만든 영상",
    reels: "인스타그램 릴스",
    official: "판결·공식 자료",
    foot: "모두 바깥 사이트로 연결됩니다. 영화·시리즈는 각색이 있어 실제 사건과 다를 수 있습니다.",
    goInfo: "정보 페이지 보기", goReel: "인스타그램에서 보기", goYoutube: "유튜브에서 보기", goBook: "책 정보 보기", go: "보러 가기",
    newWindow: "(새 창)",
    infoTag: "정보 페이지",
    dramatized: "각색",
    findBook: "서점에서 찾기",
  },
  en: {
    kind: { YOUTUBE: "YouTube", TV_PROGRAM: "TV", PODCAST: "Podcast", INSTAGRAM_REEL: "Instagram Reel", DOCUMENTARY: "Documentary", MOVIE: "Film", SERIES: "Series", BOOK: "Book" } as Partial<Record<RelatedKind, string>>,
    group: { DOCUMENTARY: "Documentaries", TV_PROGRAM: "TV", MOVIE: "Films & series", YOUTUBE: "YouTube", PODCAST: "Podcasts", BOOK: "Books" } as Partial<Record<RelatedKind, string>>,
    empty: "Nothing has been collected yet.",
    intro: "Videos and materials for looking deeper into this case.",
    ours: "Videos by Wishwind",
    reels: "Instagram Reels",
    official: "Court rulings & official records",
    foot: "All links open external sites. Films and series may be dramatized and differ from the real case.",
    goInfo: "View info page", goReel: "Watch on Instagram", goYoutube: "Watch on YouTube", goBook: "View book details", go: "Watch",
    newWindow: "(opens in a new tab)",
    infoTag: "Info page",
    dramatized: "Dramatized",
    findBook: "Find in bookstores",
  },
};
type Text = (typeof TEXT)["ko"];

const KIND_ICON: Partial<Record<RelatedKind, IconType>> = {
  YOUTUBE: LuYoutube,
  TV_PROGRAM: LuTv,
  PODCAST: LuMic,
  INSTAGRAM_REEL: FaInstagram,
  DOCUMENTARY: LuClapperboard,
  MOVIE: LuFilm,
  SERIES: LuMonitorPlay,
  BOOK: LuBookOpen,
};

/** 화면에서 묶는 순서: 다큐 → 방송 → 영화·시리즈 → 유튜브 → 팟캐스트 → 책. 등록된 관련 콘텐츠는 종류와 상관없이 모두 보여 줌 */
const GROUPS: RelatedKind[][] = [["DOCUMENTARY"], ["TV_PROGRAM"], ["MOVIE", "SERIES"], ["YOUTUBE"], ["PODCAST"], ["BOOK"]];

const OFFICIAL: SourceType[] = ["COURT", "GOVERNMENT"];

/** 표(티켓) 색: 종류마다 다른 수채 물감 */
const KIND_TONE: Partial<Record<RelatedKind, string>> = {
  DOCUMENTARY: "#7fa48b",
  TV_PROGRAM: "#d0a052",
  MOVIE: "#c47a5e",
  SERIES: "#b9785f",
  YOUTUBE: "#c4624f",
  PODCAST: "#8d84b4",
  BOOK: "#6f93b2",
  INSTAGRAM_REEL: "#c77d93",
};

/** 책은 제목으로 국내 서점 검색 결과를 바로 열 수 있게 함 (서점 상품 주소를 외우지 않아도 됨) */
const BOOKSTORES_EN = [
  { name: "Amazon", url: (q: string) => `https://www.amazon.com/s?k=${q}` },
  { name: "Goodreads", url: (q: string) => `https://www.goodreads.com/search?q=${q}` },
];
const BOOKSTORES = [
  { name: "교보문고", url: (q: string) => `https://search.kyobobook.co.kr/search?keyword=${q}` },
  { name: "영풍문고", url: (q: string) => `https://www.ypbooks.co.kr/search?keyword=${q}` },
  { name: "알라딘", url: (q: string) => `https://www.aladin.co.kr/search/wsearchresult.aspx?SearchWord=${q}` },
  { name: "YES24", url: (q: string) => `https://www.yes24.com/Product/Search?query=${q}` },
];

/** 해외 영화 DB(IMDb 등) 주소는 감상처가 아니라 정보 페이지라고 알려 줌 */
const isInfoOnly = (url: string) => /(^|\.)(imdb\.com|themoviedb\.org)$/.test(safeHost(url));
function safeHost(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

/**
 * 관련 콘텐츠 탭: 다큐·영화·유튜브(관리자가 등록) + 뉴스(연결된 소식, 사건 정리에 쓴 기사) + 공식 자료.
 * 모두 바깥 링크라 새 탭으로 열고, 사이트 안에 영상을 붙이지 않음 (저작권·용량)
 */
export function RelatedPanel({ data, locale = "ko" }: { data: CaseDetail; locale?: Locale }) {
  const tx = TEXT[locale === "en" ? "en" : "ko"];
  const related = data.relatedContents ?? [];
  const wishwindVideos = related.filter((r) => (r.kind === "YOUTUBE" || r.kind === "INSTAGRAM_REEL") && r.creator?.trim().toLowerCase() === "wishwind");
  const otherReels = related.filter((r) => r.kind === "INSTAGRAM_REEL" && r.creator?.trim().toLowerCase() !== "wishwind");
  const sources = data.sources ?? [];
  const changeUrls = new Set((data.changes ?? []).map((c) => c.sourceUrl));
  const official = sources.filter((s) => OFFICIAL.includes(s.type) && !changeUrls.has(s.url));

  const hasMedia = GROUPS.some((kinds) => related.some((r) => kinds.includes(r.kind) && !wishwindVideos.includes(r)));

  if (!hasMedia && wishwindVideos.length === 0 && otherReels.length === 0 && official.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-subtle">
        {tx.empty}
      </p>
    );
  }

  return (
    <div className="space-y-7">
      <p className="max-w-2xl text-sm leading-6 text-muted">{tx.intro}</p>
      {wishwindVideos.length > 0 && (
        <Section title={tx.ours}>
          <ul className="rc-list">
            {wishwindVideos.map((item) => <li key={item.id}><ContentCard item={item} tx={tx} /></li>)}
          </ul>
        </Section>
      )}
      {otherReels.length > 0 && <Section title={tx.reels}><ul className="rc-list">{otherReels.map((item) => <li key={item.id}><ContentCard item={item} tx={tx} /></li>)}</ul></Section>}
      {GROUPS.map((kinds) => {
        const title = tx.group[kinds[0]] ?? kinds[0];
        const items = related.filter((r) => kinds.includes(r.kind) && !wishwindVideos.includes(r));
        if (items.length === 0) return null;
        return (
          <Section key={title} title={title} count={items.length}>
            <ul className="rc-list">
              {items.map((item) => (
                <li key={item.id} className="flex flex-col gap-1.5">
                  <ContentCard item={item} tx={tx} />
                  {item.kind === "BOOK" && <BookStores title={item.title} tx={tx} en={locale === "en"} />}
                </li>
              ))}
            </ul>
          </Section>
        );
      })}

      {official.length > 0 && (
        <Section title={tx.official}>
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {official.map((s) => (
              <LinkRow
                key={s.id}
                href={s.url}
                icon={LuLandmark}
                title={s.title}
                meta={[s.publisher, s.publishedAt && formatCaseDate(s.publishedAt, "DAY", "UTC", locale)]}
              />
            ))}
          </ul>
        </Section>
      )}

      <p className="rc-foot">{tx.foot}</p>
    </div>
  );
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <h3 className="rc-group-title">{title}{count ? <small>{count}</small> : null}</h3>
      {children}
    </section>
  );
}

function ContentCard({ item, tx }: { item: RelatedContent; tx: Text }) {
  const label = tx.kind[item.kind] ?? item.kind;
  const Icon = KIND_ICON[item.kind] ?? LuClapperboard;
  const year = item.releaseYear;
  const platform = item.platform?.trim();
  // '유튜브'·'YouTube'처럼 종류 이름과 같은 플랫폼은 두 번 쓰지 않음 (영어 화면에서 한글 플랫폼명이 겹쳐 보이던 문제)
  const showPlatform = platform && ![label, TEXT.ko.kind[item.kind], TEXT.en.kind[item.kind]].some((name) => name?.toLocaleLowerCase() === platform.toLocaleLowerCase());
  const go = isInfoOnly(item.url) ? tx.goInfo : item.kind === "INSTAGRAM_REEL" ? tx.goReel : item.kind === "YOUTUBE" ? tx.goYoutube : item.kind === "BOOK" ? tx.goBook : tx.go;
  return (
    <article className="rc-ticket" style={{ "--k": KIND_TONE[item.kind] ?? "#c9a46a" } as React.CSSProperties}>
      <div className="rc-stub" aria-hidden="true">
        <Icon />
        <span className="rc-kind">{label}</span>
        {year && <span className="rc-year">{year}</span>}
      </div>
      <div className="rc-body">
        <div className="rc-meta">
          {showPlatform && <span>{platform}</span>}
          {item.creator && !(platform && item.creator.includes(platform)) && <span>{item.creator}</span>}
          {isInfoOnly(item.url) && <span className="rc-tag">{tx.infoTag}</span>}
          {item.isDramatized && <span className="rc-tag">{tx.dramatized}</span>}
        </div>
        <h4 className="rc-title">{item.title}</h4>
        {item.note && <RelatedDescription text={item.note} />}
        <a href={item.url} target="_blank" rel="noreferrer noopener" className="rc-go" aria-label={`${item.title} ${go} ${tx.newWindow}`}><span className="sr-only">{go}</span><LuArrowUpRight aria-hidden className="rc-arrow" /></a>
      </div>
    </article>
  );
}

function BookStores({ title, tx, en }: { title: string; tx: Text; en: boolean }) {
  const q = encodeURIComponent(title);
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs text-subtle">
      <span>{tx.findBook}</span>
      {(en ? [...BOOKSTORES_EN, ...BOOKSTORES] : BOOKSTORES).map((b) => (
        <a key={b.name} href={b.url(q)} target="_blank" rel="noreferrer noopener" className="font-medium text-brand-fg hover:opacity-70">
          {b.name}
        </a>
      ))}
    </p>
  );
}

function LinkRow({
  href,
  icon: Icon,
  title,
  meta,
  badge,
}: {
  href: string;
  icon: IconType;
  title: string;
  meta: (string | null | false | undefined)[];
  badge?: string;
}) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noreferrer noopener"
        className="flex items-start gap-3 px-4 py-3 text-sm transition-colors hover:bg-background"
      >
        <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-subtle" />
        <span className="min-w-0 flex-1">
          <span className="leading-6">
            {badge && (
              <span className="mr-1.5 rounded bg-brand/10 px-1.5 py-px text-[0.6875rem] font-medium text-brand-fg">
                {badge}
              </span>
            )}
            {title}
          </span>
          <span className="block text-xs text-subtle">{meta.filter(Boolean).join(" · ")}</span>
        </span>
      </a>
    </li>
  );
}
