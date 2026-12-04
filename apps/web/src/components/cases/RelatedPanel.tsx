import type { IconType } from "react-icons";
import { FaInstagram } from "react-icons/fa";
import {
  LuBookOpen,
  LuClapperboard,
  LuExternalLink,
  LuFilm,
  LuLandmark,
  LuMic,
  LuMonitorPlay,
  LuTv,
  LuYoutube,
} from "react-icons/lu";
import { formatCaseDate } from "@/lib/cases/labels";
import { RelatedDescription } from "./RelatedDescription";
import type { CaseDetail, RelatedContent, RelatedKind, SourceType } from "@/lib/cases/types";

const KIND: Partial<Record<RelatedKind, { label: string; icon: IconType }>> = {
  YOUTUBE: { label: "유튜브", icon: LuYoutube },
  TV_PROGRAM: { label: "방송", icon: LuTv },
  PODCAST: { label: "팟캐스트", icon: LuMic },
  INSTAGRAM_REEL: { label: "인스타그램 릴스", icon: FaInstagram },
  DOCUMENTARY: { label: "다큐멘터리", icon: LuClapperboard },
  MOVIE: { label: "영화", icon: LuFilm },
  SERIES: { label: "시리즈", icon: LuMonitorPlay },
  BOOK: { label: "책", icon: LuBookOpen },
};

/** 화면에서 묶는 순서: 다큐 → 방송 → 영화·시리즈 → 유튜브 → 팟캐스트 → 책. 등록된 관련 콘텐츠는 종류와 상관없이 모두 보여 줌 */
const GROUPS: { title: string; kinds: RelatedKind[] }[] = [
  { title: "다큐", kinds: ["DOCUMENTARY"] },
  { title: "방송", kinds: ["TV_PROGRAM"] },
  { title: "영화·시리즈", kinds: ["MOVIE", "SERIES"] },
  { title: "유튜브", kinds: ["YOUTUBE"] },
  { title: "팟캐스트", kinds: ["PODCAST"] },
  { title: "책", kinds: ["BOOK"] },
];

const OFFICIAL: SourceType[] = ["COURT", "GOVERNMENT"];

/** 책은 제목으로 국내 서점 검색 결과를 바로 열 수 있게 함 (서점 상품 주소를 외우지 않아도 됨) */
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
export function RelatedPanel({ data }: { data: CaseDetail }) {
  const related = data.relatedContents ?? [];
  const wishwindVideos = related.filter((r) => (r.kind === "YOUTUBE" || r.kind === "INSTAGRAM_REEL") && r.creator?.trim().toLowerCase() === "wishwind");
  const otherReels = related.filter((r) => r.kind === "INSTAGRAM_REEL" && r.creator?.trim().toLowerCase() !== "wishwind");
  const sources = data.sources ?? [];
  const official = sources.filter((s) => OFFICIAL.includes(s.type));

  const hasMedia = GROUPS.some(({ kinds }) => related.some((r) => kinds.includes(r.kind) && !wishwindVideos.includes(r)));

  if (!hasMedia && wishwindVideos.length === 0 && otherReels.length === 0 && official.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-subtle">
        아직 모아 둔 콘텐츠가 없습니다.
      </p>
    );
  }

  return (
    <div className="space-y-7">
      <p className="max-w-2xl text-sm leading-6 text-muted">이 사건을 더 깊이 살펴볼 수 있는 영상과 자료를 모았습니다.</p>
      {wishwindVideos.length > 0 && (
        <Section title="위시윈드가 만든 영상">
          <ul className="grid gap-3">
            {wishwindVideos.map((item) => <li key={item.id}><ContentCard item={item} /></li>)}
          </ul>
        </Section>
      )}
      {otherReels.length > 0 && <Section title="인스타그램 릴스"><ul className="grid gap-3">{otherReels.map((item) => <li key={item.id}><ContentCard item={item} /></li>)}</ul></Section>}
      {GROUPS.map(({ title, kinds }) => {
        const items = related.filter((r) => kinds.includes(r.kind) && !wishwindVideos.includes(r));
        if (items.length === 0) return null;
        return (
          <Section key={title} title={title}>
            <ul className="grid gap-3">
              {items.map((item) => (
                <li key={item.id} className="flex flex-col gap-1.5">
                  <ContentCard item={item} />
                  {item.kind === "BOOK" && <BookStores title={item.title} />}
                </li>
              ))}
            </ul>
          </Section>
        );
      })}

      {official.length > 0 && (
        <Section title="판결·공식 자료">
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {official.map((s) => (
              <LinkRow
                key={s.id}
                href={s.url}
                icon={LuLandmark}
                title={s.title}
                meta={[s.publisher, s.publishedAt && formatCaseDate(s.publishedAt, "DAY")]}
              />
            ))}
          </ul>
        </Section>
      )}

      <p className="rounded-lg border border-line bg-background/50 px-4 py-3 text-xs leading-5 text-muted">
        외부 사이트로 연결됩니다. 영화·시리즈의 각색 내용은 실제 사건과 다를 수 있습니다.
      </p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <div className="mb-3 flex items-center gap-2.5">
        <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <span aria-hidden className="h-px flex-1 bg-line" />
      </div>
      {children}
    </section>
  );
}

function ContentCard({ item }: { item: RelatedContent }) {
  const kindMeta = KIND[item.kind] ?? { label: item.kind, icon: LuClapperboard };
  const { label, icon: Icon } = kindMeta;
  const year = item.releaseYear;
  const platform = item.platform?.trim();
  const showPlatform = platform && platform.toLocaleLowerCase() !== label.toLocaleLowerCase();
  return (
    <article className="group relative flex h-full min-w-0 gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brand/50 hover:bg-background/60 sm:gap-4 sm:p-5">
      <span aria-hidden className="absolute inset-y-4 left-0 w-0.5 rounded-r-full bg-brand/60" />
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-brand/15 bg-brand/10 text-brand-fg sm:size-11">
        <Icon aria-hidden className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-5 text-muted">
          <span className="font-semibold text-brand-fg">{label}</span>
          {showPlatform && <><span aria-hidden>·</span><span>{platform}</span></>}
          {year && <><span aria-hidden>·</span><span>{year}</span></>}
          {isInfoOnly(item.url) && <span className="rounded-md border border-line px-1.5 text-[11px]">정보 페이지</span>}
          {item.isDramatized && <span className="rounded-md border border-line px-1.5 text-[11px]">각색</span>}
        </div>
        <h4 className="mt-1 break-words text-base font-semibold leading-6 text-foreground [overflow-wrap:anywhere]">{item.title}</h4>
        {item.creator && <p className="mt-1 text-xs text-muted">{item.creator}</p>}
        {item.note && <RelatedDescription text={item.note} />}
        <a href={item.url} target="_blank" rel="noreferrer noopener" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-fg after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">{isInfoOnly(item.url) ? "정보 페이지 보기" : item.kind === "INSTAGRAM_REEL" ? "인스타그램에서 릴스 보기" : item.kind === "YOUTUBE" ? "유튜브에서 영상 보기" : "콘텐츠 보기"}<LuExternalLink aria-hidden className="size-3.5" /></a>
      </div>
    </article>
  );
}

function BookStores({ title }: { title: string }) {
  const q = encodeURIComponent(title);
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs text-subtle">
      <span>서점에서 찾기</span>
      {BOOKSTORES.map((b) => (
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
              <span className="mr-1.5 rounded bg-brand/10 px-1.5 py-px text-[11px] font-medium text-brand-fg">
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
