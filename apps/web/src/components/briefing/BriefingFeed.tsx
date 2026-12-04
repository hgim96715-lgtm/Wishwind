import Link from "next/link";
import { LuPin } from "react-icons/lu";
import { TimeAgo } from "@/components/common/TimeAgo";
import type { BoardItem } from "@/components/briefing/DepartureBoard";
// 안내판형(DepartureBoard)도 남겨 둠. 같은 items로 바꿔 끼울 수 있음
import { CrimeStats } from "@/components/stats/CrimeStats";
import { getPoliceCounts } from "@/lib/stats/api";
import { getBriefing, type Briefing, type BriefingKind, type BriefingPost } from "@/lib/briefing/api";
import { ApiUnavailableError } from "@/lib/cases/api";
import { CATEGORY_COLOR, CATEGORY_LABEL, COUNTRY_LABEL, caseRoomCountry, caseStamp, stampOfKey } from "@/lib/cases/labels";
import type { Country } from "@/lib/cases/types";
import { NewMissingCard } from "@/components/briefing/NewMissingCard";

const KIND: Record<BriefingKind, { label: string; color: string; tab: string }> = {
  NOTICE: { label: "공지", color: "#4f78a8", tab: "NOTICE" },
  NEWS: { label: "새 소식", color: "#3f8f84", tab: "NEWS" },
  CASE_UPDATE: { label: "사건 변경", color: "#c46a4b", tab: "UPDATE" },
  OPINION: { label: "사람들의 생각", color: "#8a5f8f", tab: "VOICES" },
};

const dateFmt = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium" });
const formatDate = (iso: string | null) => (iso ? dateFmt.format(new Date(iso)) : "");
const timeFmt = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const formatTime = (iso: string | null) => (iso ? timeFmt.format(new Date(iso)) : "--:--");
const BOARD_MAX = 10;
// API가 아직 board를 주지 않는 경우(배포 순서·캐시)에도 페이지가 깨지지 않도록
const POSTS_SHOWN = 3;

/** 새 소식과 브리핑 글을 최근 순으로 섞어 안내판에 올릴 10개를 고름 */
function boardItems(data: Briefing): BoardItem[] {
  const news = data.news.map((n) => ({
    at: n.publishedAt,
    item: {
      id: `news-${n.id}`,
      time: formatTime(n.publishedAt),
      kind: KIND.NEWS.label,
      kindColor: KIND.NEWS.color,
      title: n.titleKo ?? n.title,
      region: n.region,
      source: n.publisher,
      href: n.url,
      external: true,
    },
  }));
  const posts = data.posts.map((p) => ({
    at: p.publishedAt,
    item: {
      id: `post-${p.id}`,
      time: formatTime(p.publishedAt),
      kind: KIND[p.kind].label,
      kindColor: KIND[p.kind].color,
      title: p.title,
      region: "",
      source: "브리핑룸",
      href: p.case ? `/cases/${p.case.slug}` : `#post-${p.id}`,
      external: false,
    },
  }));
  return [...news, ...posts]
    .sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""))
    .slice(0, BOARD_MAX)
    .map((x) => x.item);
}


/** 홈과 같은 모양의 구역 제목 */
function SectionHead({ id, title, sub, link }: { id: string; title: string; sub?: string; link?: { href: string; label: string } }) {
  return (
    <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
      <div>
        <h2 id={id} className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h2>
        {sub && <p className="mt-1.5 text-sm text-muted">{sub}</p>}
      </div>
      {link && (
        <Link href={link.href} className="self-start whitespace-nowrap text-sm font-medium text-muted underline-offset-4 hover:text-foreground hover:underline sm:self-auto sm:pb-1">
          {link.label}
        </Link>
      )}
    </div>
  );
}

export function BriefingSkeleton() {
  return (
    <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_300px]" aria-busy>
      <div className="space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-surface" />
    </div>
  );
}

export async function BriefingFeed() {
  let data: Briefing;
  try {
    data = await getBriefing();
  } catch (error) {
    // 브리핑룸은 부가 페이지라 API 오류가 나도 페이지 전체를 깨뜨리지 않고 안내만 보여 줌
    console.error(error instanceof ApiUnavailableError ? error.message : error);
    return <p className="mt-10 text-sm text-muted">브리핑을 불러오지 못했습니다. 잠시 뒤 다시 와 주세요.</p>;
  }
  // 경찰청 통계는 곁들이는 정보라 못 받아도 브리핑룸은 그대로 보여 줌 (그 기준 전환 버튼만 빠짐)
  const police = await getPoliceCounts();
  return (
    <div className="mt-4 space-y-20 md:space-y-24">
      {data.notices.length > 0 && <Notices notices={data.notices} />}
      <div>
        <SectionHead id="feed-title" title="오늘의 소식" sub="국내외 사건·실종 기사와 브리핑룸 글을 모았어요." />
        <div className={`grid gap-6 ${data.missing.length > 0 ? "lg:grid-cols-[minmax(0,1fr)_19rem]" : ""}`}>
          <NewsWire items={boardItems(data)} news={data.news} />
          {data.missing.length > 0 && (
            <div className="min-w-0 lg:sticky lg:top-6 lg:self-start">
              <NewMissing missing={data.missing} />
            </div>
          )}
        </div>
        <section aria-labelledby="feed-title" className="mt-5 min-w-0">
          {data.posts.length === 0 ? (
            data.news.length === 0 && (
              <p className="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-muted">
                아직 올라온 브리핑이 없습니다. 새 소식이 생기면 이곳에 정리해 두겠습니다.
              </p>
            )
          ) : (
            <>
              <ul className="space-y-4">
                {data.posts.slice(0, POSTS_SHOWN).map((p) => (
                  <PostCard key={p.id} post={p} />
                ))}
              </ul>
              {data.posts.length > POSTS_SHOWN && (
                <details className="group mt-4">
                  <summary className="inline-flex min-h-10 cursor-pointer list-none items-center rounded-full bg-surface px-4 text-sm font-medium text-muted hover:text-foreground">
                    <span className="group-open:hidden">브리핑 {data.posts.length - POSTS_SHOWN}개 더 보기</span>
                    <span className="hidden group-open:inline">접기</span>
                  </summary>
                  <ul className="mt-4 space-y-4">
                    {data.posts.slice(POSTS_SHOWN).map((p) => (
                      <PostCard key={p.id} post={p} />
                    ))}
                  </ul>
                </details>
              )}
            </>
          )}
        </section>
      </div>
      <RecentCases cases={data.recentCases} />
      <CrimeStats ourCases={<CaseStats stats={data.stats} embedded />} police={police} />
    </div>
  );
}


const REGION_FLAG = { KR: "🇰🇷", US: "🇺🇸", GB: "🇬🇧", JP: "🇯🇵", CN: "🇨🇳", OTHER: "🌐" } as const;

const WIRE_COUNTRY: Record<string, string> = { KR: "한국", US: "미국", GB: "영국", JP: "일본", CN: "기타", OTHER: "기타" };

/** 오늘의 소식: 맨 위 한 건은 크게, 이어지는 소식은 시각 순 목록. 나머지 기사는 펼쳐 봄 */
function NewsWire({ items, news }: { items: BoardItem[]; news: Briefing["news"] }) {
  if (items.length === 0) return null;
  const [lead, ...rest] = items;
  const ext = (it: BoardItem) => (it.external ? { target: "_blank", rel: "noreferrer noopener" } : {});
  return (
    <div className="min-w-0 overflow-hidden rounded-3xl bg-surface">
      <a href={lead.href} {...ext(lead)} className="group block px-6 pb-7 pt-6 sm:px-8 sm:pt-8">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="relative flex size-2">
            <span className="absolute inset-0 animate-ping rounded-full opacity-60 motion-reduce:hidden" style={{ backgroundColor: lead.kindColor }} />
            <span className="relative size-2 rounded-full" style={{ backgroundColor: lead.kindColor }} />
          </span>
          <span className="font-semibold" style={{ color: lead.kindColor }}>{lead.kind}</span>
          <span className="tabular-nums text-subtle">{lead.time}</span>
          {lead.region && <span className="text-subtle">{WIRE_COUNTRY[lead.region] ?? lead.region}</span>}
        </p>
        <h3 className="mt-4 text-[clamp(1.45rem,4.2vw,2.15rem)] font-extrabold leading-[1.28] tracking-[-0.025em] break-keep decoration-2 underline-offset-[6px] group-hover:underline">
          {lead.title}
        </h3>
        {lead.source && <p className="mt-3 text-sm text-muted">{lead.source}</p>}
      </a>
      {rest.length > 0 && (
        <ol className="border-t border-line">
          {rest.slice(0, 6).map((it) => (
            <li key={it.id} className="border-b border-line last:border-b-0">
              <a href={it.href} {...ext(it)} className="group grid grid-cols-[3rem_minmax(0,1fr)] gap-3 px-6 py-4 transition-colors hover:bg-background/50 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:px-8">
                <span className="pt-0.5 text-sm tabular-nums text-subtle">{it.time}</span>
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug break-keep underline-offset-4 group-hover:underline">{it.title}</span>
                  <span className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-muted">
                    <span style={{ color: it.kindColor }}>{it.kind}</span>
                    {it.source && <span>{it.source}</span>}
                    {it.region && <span>{WIRE_COUNTRY[it.region] ?? it.region}</span>}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      )}
      {news.length > 0 && <NewsList news={news} />}
    </div>
  );
}

/** 헤드라인판 아래 한 줄. 펼치면 새 소식 전체 목록 (기사 본문은 옮기지 않고 제목·언론사·원문 링크만) */
function NewsList({ news }: { news: Briefing["news"] }) {
  return (
    <details className="group border-t border-line px-6 py-4 sm:px-8">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-muted hover:text-foreground">
        <span className="group-open:hidden">새 소식 {news.length}건 모두 보기</span>
        <span className="hidden group-open:inline">접기</span>
      </summary>
      <ul className="mt-1 divide-y divide-line/70">
        {news.map((n) => (
          <NewsItem key={n.id} n={n} />
        ))}
      </ul>
      <p className="mt-1 text-[11px] text-subtle">기사 내용은 각 언론사 원문에서 확인해 주세요.</p>
    </details>
  );
}

function NewsItem({ n }: { n: Briefing["news"][number] }) {
  return (
    <li className="py-2.5">
      <a href={n.url} target="_blank" rel="noreferrer noopener" className="font-medium leading-snug transition-opacity hover:opacity-70">
        {n.region !== "KR" && <span className="mr-1">{REGION_FLAG[n.region]}</span>}
        {n.titleKo ?? n.title}
      </a>
      <p className="mt-0.5 text-xs text-subtle">
        {n.publisher}
        {n.publishedAt && (
          <>
            {" · "}
            <TimeAgo iso={n.publishedAt} />
          </>
        )}
        {n.case && (
          <>
            {" · "}
            <Link href={`/cases/${n.case.slug}`} className="text-brand-fg transition-opacity hover:opacity-70">
              {n.case.title} 사건 파일
            </Link>
          </>
        )}
      </p>
    </li>
  );
}

function RecentCases({ cases }: { cases: Briefing["recentCases"] }) {
  if (cases.length === 0) return null;
  return (
    <section aria-labelledby="recent-title">
      <SectionHead id="recent-title" title="최근 들어온 사건 파일" sub="사건방에 새로 정리된 사건이에요." link={{ href: "/cases", label: "사건방 전체 보기" }} />
      <ul className="grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {cases.slice(0, 3).map((c) => {
          const color = CATEGORY_COLOR[c.category];
          const stamp = caseStamp(c);
          return (
            <li key={c.slug}>
              {/* 서류철 모양: 위 탭에 사건 종류, 안쪽에 제목과 요약 */}
              <Link href={`/cases/${c.slug}`} className="group flex h-full flex-col outline-none">
                <span
                  className="relative z-10 ml-4 inline-flex w-fit items-center gap-1.5 rounded-t-xl px-3.5 pb-1.5 pt-2 text-xs font-semibold"
                  style={{ backgroundColor: `color-mix(in srgb, ${color} 22%, var(--surface))`, color }}
                >
                  {CATEGORY_LABEL[c.category]}
                </span>
                <span
                  className="flex flex-1 flex-col rounded-2xl border-t-[3px] bg-surface p-5 transition-transform duration-300 group-hover:-translate-y-1 group-focus-visible:ring-2 group-focus-visible:ring-foreground motion-reduce:transition-none"
                  style={{ borderTopColor: `color-mix(in srgb, ${color} 22%, var(--surface))` }}
                >
                  <span className="flex items-center gap-2 text-xs text-subtle">
                    <span className="rounded-full border px-2 py-px font-semibold" style={{ color: stamp.color, borderColor: `${stamp.color}66` }}>{stamp.label}</span>
                    <span>{COUNTRY_LABEL[caseRoomCountry(c.country)]}</span>
                    <span className="ml-auto">{formatDate(c.createdAt)}</span>
                  </span>
                  <span className="mt-3 block text-lg font-bold leading-snug tracking-tight break-keep underline-offset-4 group-hover:underline">{c.title}</span>
                  <span className="mt-2 line-clamp-3 block text-sm leading-6 text-muted">{c.summary}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Notices({ notices }: { notices: BriefingPost[] }) {
  return (
    <section aria-label="공지사항" className="rounded-2xl bg-surface p-5">
      <ul className="space-y-3">
        {notices.map((n) => (
          <li key={n.id}>
            <details>
              <summary className="flex cursor-pointer list-none items-center gap-2">
                {n.isPinned ? <LuPin aria-label="고정" className="size-4 text-steel-ink" /> : <span className="text-steel-ink">•</span>}
                <span className="text-xs font-semibold text-steel-ink">공지</span>
                <span className="font-medium">{n.title}</span>
                <span className="ml-auto shrink-0 text-xs text-subtle">{formatDate(n.publishedAt)}</span>
              </summary>
              <p className="mt-2 whitespace-pre-wrap pl-6 text-sm leading-relaxed text-muted">{n.body}</p>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 사건 파일 메모지처럼 보이는 카드. 왼쪽 색 띠로 종류를 구분하고 글자 라벨도 함께 씀 */
function PostCard({ post }: { post: BriefingPost }) {
  const kind = KIND[post.kind];
  const long = post.body.length > 220;
  return (
    <li id={`post-${post.id}`} className="scroll-mt-24 rounded-2xl bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: kind.color }} />
        <span className="font-semibold" style={{ color: kind.color }}>{kind.label}</span>
        {post.isPinned && <LuPin aria-label="고정" className="size-3.5 text-subtle" />}
        <span className="ml-auto text-subtle">{formatDate(post.publishedAt)}</span>
      </div>
      <h3 className="mt-2.5 text-lg font-bold leading-snug break-keep">{post.title}</h3>
      {long ? (
        <details className="group mt-2">
          <summary className="cursor-pointer list-none text-sm leading-relaxed text-muted">
            <span className="group-open:hidden">
              {post.body.slice(0, 200)}… <span className="text-foreground underline">더 읽기</span>
            </span>
          </summary>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{post.body}</p>
        </details>
      ) : (
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">{post.body}</p>
      )}
      {post.case && (
        <Link href={`/cases/${post.case.slug}`} className="mt-3 inline-block text-sm text-brand-fg transition-opacity hover:opacity-70">
          {post.case.title} 사건 파일 보기
        </Link>
      )}
    </li>
  );
}

/** 사건방과 같게 중국은 기타로 합쳐 셈 */
function countryCounts(rows: { key: Country; count: number }[]) {
  const merged = new Map<Country, number>();
  for (const r of rows) {
    const k = caseRoomCountry(r.key);
    merged.set(k, (merged.get(k) ?? 0) + r.count);
  }
  // 기타는 맨 뒤, 나머지는 많은 순
  return [...merged.entries()].sort(([a, x], [b, y]) => (a === "OTHER" ? 1 : b === "OTHER" ? -1 : y - x));
}

function CaseStats({ stats, embedded = false }: { stats: Briefing["stats"]; embedded?: boolean }) {
  const max = Math.max(1, ...stats.byCategory.map((c) => c.count));
  return (
    <section aria-labelledby="case-mix-title" className={embedded ? "" : "rounded-xl border border-line bg-surface p-5"}>
      <h3 id="case-mix-title" className="font-semibold">어떤 사건이 많을까요?</h3>
      <p className="mt-1 text-xs text-subtle">공개된 사건 파일 {stats.total}건 기준</p>
      <ul className="mt-4 space-y-2.5">
        {stats.byCategory.map((c) => (
          <li key={c.key} className="text-sm">
            <div className="flex justify-between">
              <span>{CATEGORY_LABEL[c.key]}</span>
              <span className="tabular-nums text-muted">{c.count}</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-line/60">
              <div className="h-1.5 rounded-full" style={{ width: `${(c.count / max) * 100}%`, backgroundColor: CATEGORY_COLOR[c.key] }} />
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
        {stats.byStatus.map((s) => {
          const stamp = stampOfKey(s.key);
          if (!stamp) return null;
          return (
            <span
              key={s.key}
              className="rounded-full border px-2.5 py-0.5 text-xs"
              style={{ color: stamp.color, borderColor: `${stamp.color}55` }}
            >
              {stamp.label} {s.count}
            </span>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-subtle">
        {countryCounts(stats.byCountry).map(([k, n]) => `${COUNTRY_LABEL[k]} ${n}`).join(" · ")}
      </p>
    </section>
  );
}

function NewMissing({ missing }: { missing: Briefing["missing"] }) {
  return <NewMissingCard missing={missing} />;
}
