import Link from "@/i18n/Link";
import { LuPin } from "react-icons/lu";
import { CrimeStats } from "@/components/stats/CrimeStats";
import { CRIME_RATE } from "@/lib/stats/crime";
import { BriefingMast } from "@/components/briefing/BriefingMast";
import { getPoliceCounts } from "@/lib/stats/api";
import { getBriefing, type Briefing, type BriefingKind, type BriefingPost } from "@/lib/briefing/api";
import { ApiUnavailableError } from "@/lib/cases/api";
import { CATEGORY_COLOR, caseLabels, caseRoomCountry, caseStamp, stampOfKey } from "@/lib/cases/labels";
import { getT } from "@/i18n/server";
import type { Locale } from "@/i18n/config";
import type { Country } from "@/lib/cases/types";
import { LiveNewsWire } from "@/components/briefing/LiveNewsWire";
import { NewMissingCard } from "@/components/briefing/NewMissingCard";

const KIND: Record<BriefingKind, { label: string; en: string; color: string; tab: string }> = {
  NOTICE: { label: "공지", en: "Notice", color: "#4f78a8", tab: "NOTICE" },
  NEWS: { label: "새 소식", en: "News", color: "#3f8f84", tab: "NEWS" },
  CASE_UPDATE: { label: "사건 변경", en: "Case update", color: "#c46a4b", tab: "UPDATE" },
  OPINION: { label: "사람들의 생각", en: "Voices", color: "#8a5f8f", tab: "VOICES" },
};

const dateFmt = { ko: new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium" }), en: new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", dateStyle: "medium" }) };
const formatDate = (iso: string | null, locale: Locale = "ko") => (iso ? dateFmt[locale].format(new Date(iso)) : "");
const POSTS_SHOWN = 3;

/** 홈과 같은 모양의 구역 제목 (새 틀의 고운 바탕 제목) */
function SectionHead({ id, title, sub, link }: { id: string; title: string; sub?: string; link?: { href: string; label: string } }) {
  return (
    <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
      <div>
        <h2 id={id} className="pv2-h2">{title}</h2>
        {sub && <p className="pv2-sub">{sub}</p>}
      </div>
      {link && (
        <Link href={link.href} className="hv2-chip self-start sm:self-auto">
          {link.label}
        </Link>
      )}
    </div>
  );
}

export function BriefingSkeleton({ label = "브리핑을 불러오는 중" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="mt-4">
      <div className="sk-stack" style={{ marginBottom: "1.2rem" }}><span className="sk-line sk-line--lg" style={{ width: "9rem" }} /><span className="sk-line" style={{ width: "min(100%, 16rem)" }} /></div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="sk-panel sk-stack">
          <span className="sk-line sk-line--lg" style={{ width: "70%" }} /><span className="sk-line" style={{ width: "95%" }} />
          {[0, 1, 2, 3].map((i) => <span key={i} className="sk-line" style={{ width: `${88 - i * 7}%`, height: "1rem", marginTop: "0.9rem" }} />)}
        </div>
        <ul className="pv2-cabinet" style={{ gridTemplateColumns: "1fr", marginTop: 0 }} aria-hidden>{[0, 1].map((i) => <li key={i} className="sk-folder"><span className="sk-line" style={{ width: "50%" }} /><span className="sk-line" style={{ width: "85%" }} /></li>)}</ul>
      </div>
    </div>
  );
}

export async function BriefingFeed() {
  const { locale } = await getT();
  const en = locale === "en";
  let data: Briefing;
  try {
    data = await getBriefing(locale);
  } catch (error) {
    // 바람 브리핑은 부가 페이지라 API 오류가 나도 페이지 전체를 깨뜨리지 않고 안내만 보여 줌
    console.error(error instanceof ApiUnavailableError ? error.message : error);
    return <p className="mt-10 text-sm text-muted">{en ? "Couldn't load the briefing. Please come back in a little while." : "브리핑을 불러오지 못했습니다. 잠시 뒤 다시 와 주세요."}</p>;
  }
  // 경찰청 통계는 곁들이는 정보라 못 받아도 바람 브리핑은 그대로 보여 줌 (그 기준 전환 버튼만 빠짐)
  const police = await getPoliceCounts();
  return (
    <div className="mt-4 space-y-20 md:space-y-24">
      {data.notices.length > 0 && <Notices notices={data.notices} locale={locale} />}
      <div>
        <BriefingMast />
        <SectionHead id="feed-title" title={en ? "Today's news" : "오늘의 소식"} sub={en ? "Crime and missing-person news from Korea and abroad, plus our briefing posts." : "국내외 사건·실종 기사와 바람 브리핑 글을 모았어요."} />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <LiveNewsWire initial={{ news: data.news, posts: data.posts }} />
            <div className="min-w-0 lg:sticky lg:top-6 lg:self-start">
              <NewMissingCard />
            </div>
        </div>
        <section aria-labelledby="feed-title" className="mt-5 min-w-0">
          {data.posts.length === 0 ? (
            data.news.length === 0 && (
              <p className="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-muted">
                {en ? "No briefings yet. New updates will be collected here." : "아직 올라온 브리핑이 없습니다. 새 소식이 생기면 이곳에 정리해 두겠습니다."}
              </p>
            )
          ) : (
            <>
              <ul className="space-y-4">
                {data.posts.slice(0, POSTS_SHOWN).map((p) => (
                  <PostCard key={p.id} post={p} locale={locale} />
                ))}
              </ul>
              {data.posts.length > POSTS_SHOWN && (
                <details className="group mt-4">
                  <summary className="inline-flex min-h-10 cursor-pointer list-none items-center rounded-full bg-surface px-4 text-sm font-medium text-muted hover:text-foreground">
                    <span className="group-open:hidden">{en ? `Show ${data.posts.length - POSTS_SHOWN} more` : `브리핑 ${data.posts.length - POSTS_SHOWN}개 더 보기`}</span>
                    <span className="hidden group-open:inline">{en ? "Show less" : "접기"}</span>
                  </summary>
                  <ul className="mt-4 space-y-4">
                    {data.posts.slice(POSTS_SHOWN).map((p) => (
                      <PostCard key={p.id} post={p} locale={locale} />
                    ))}
                  </ul>
                </details>
              )}
            </>
          )}
        </section>
      </div>
      <RecentCases cases={data.recentCases} locale={locale} />
      <NumbersFold en={en}>
        <CrimeStats bare ourCases={<CaseStats stats={data.stats} embedded locale={locale} />} police={police} />
      </NumbersFold>
    </div>
  );
}



/**
 * 숫자로 보기: 처음엔 한 장짜리 요약(전체·가장 많이 준 것·가장 많이 는 것)만 보이고,
 * 펼치면 공식 통계 전체(추이·재범·우리 사건 기록)가 나옴. 숫자는 모두 원본 통계에서 계산만 함
 */
function NumbersFold({ en, children }: { en: boolean; children: React.ReactNode }) {
  const rows = CRIME_RATE.map((c) => {
    const first = c.points[0], last = c.points[c.points.length - 1];
    return { id: c.id, label: c.label, from: first[0], to: last[0], pct: ((last[1] - first[1]) / first[1]) * 100 };
  });
  const LABEL_EN: Record<string, string> = { all: "All criminal offenses", murder: "Murder", robbery: "Robbery", sexual: "Sexual violence", assault: "Assault", theft: "Theft" };
  const all = rows.find((r) => r.id === "all")!;
  const rest = rows.filter((r) => r.id !== "all");
  const down = rest.reduce((a, b) => (b.pct < a.pct ? b : a));
  const up = rest.reduce((a, b) => (b.pct > a.pct ? b : a));
  const pct = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(0)}%`;
  const tile = (r: typeof all, tone: "flat" | "down" | "up") => (
    <span className="pv2-num" data-tone={tone}>
      <b>{pct(r.pct)}</b>
      <span>{en ? LABEL_EN[r.id] ?? r.label : r.label}</span>
    </span>
  );
  return (
    <section aria-labelledby="numbers-fold-title">
      <details className="pv2-card pv2-fold group">
        <summary className="pv2-fold__sum">
          <span className="block">
            <span className="hv2-eyebrow">By the numbers</span>
            <span id="numbers-fold-title" className="pv2-h2 block">{en ? "Crime, by the numbers" : "숫자로 보는 범죄"}</span>
            <span className="pv2-sub block">{en ? `Official statistics per 100,000 people, ${all.from} → ${all.to}.` : `공식 통계, 인구 10만 명당 ${all.from}년 → ${all.to}년 변화예요.`}</span>
          </span>
          <span className="pv2-nums">
            {tile(all, Math.abs(all.pct) < 5 ? "flat" : all.pct < 0 ? "down" : "up")}
            {tile(down, "down")}
            {tile(up, "up")}
          </span>
          <span className="pv2-fold__open"><span className="group-open:hidden">{en ? "Open full statistics" : "통계 자세히 펼치기"}</span><span className="hidden group-open:inline">{en ? "Fold" : "접기"}</span></span>
        </summary>
        <div className="pv2-fold__body">{children}</div>
      </details>
    </section>
  );
}

const RECENT_TAB: Partial<Record<Country, string>> = { KR: "#c67b5c", US: "#7f99b2", JP: "#d3a654", GB: "#76a487" };

function RecentCases({ cases, locale }: { cases: Briefing["recentCases"]; locale: Locale }) {
  if (cases.length === 0) return null;
  const en = locale === "en";
  const L = caseLabels(locale);
  return (
    <section aria-labelledby="recent-title">
      <SectionHead id="recent-title" title={en ? "New case files" : "최근 들어온 사건 파일"} sub={en ? "Cases recently added to the case archive." : "사건 기록실에 새로 정리된 사건이에요."} link={{ href: "/cases", label: en ? "Open the case archive" : "사건 기록실 전체 보기" }} />
      <ul className="pv2-cabinet">
        {cases.slice(0, 3).map((c) => {
          const stamp = caseStamp(c, locale);
          const country = caseRoomCountry(c.country);
          const y = c.occurredAt?.slice(0, 4);
          return (
            <li key={c.slug}>
              <Link href={`/cases/${c.slug}`} className="hv2-folder pv2-folder" style={{ ["--tab" as string]: RECENT_TAB[country] ?? "#b9975b" }}>
                <span className="hv2-folder__tab">
                  {y && <span>{y}</span>}
                  {y && <span aria-hidden>·</span>}
                  <span>{L.country[country]}</span>
                  <span className="pv2-badge" style={{ color: stamp.color }}>{stamp.label}</span>
                </span>
                <span className="hv2-folder__body">
                  <span className="hv2-folder__paper">
                    <span className="flex items-center gap-1.5 text-[0.68rem] font-semibold text-[color:var(--ink-faint)]">
                      <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: CATEGORY_COLOR[c.category] }} />
                      {L.category[c.category]}
                    </span>
                    <span className="hv2-folder__sum">{c.summary}</span>
                  </span>
                  <span className="hv2-folder__front">
                    <span className="hv2-folder__title">{c.title}</span>
                    <span className="hv2-folder__meta">{en ? "Filed " : ""}{formatDate(c.createdAt, locale)}{en ? "" : " 정리"}</span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Notices({ notices, locale }: { notices: BriefingPost[]; locale: Locale }) {
  const en = locale === "en";
  return (
    <section aria-label={en ? "Notices" : "공지사항"} className="rounded-2xl bg-surface p-5">
      <ul className="space-y-3">
        {notices.map((n) => (
          <li key={n.id}>
            <details>
              <summary className="flex cursor-pointer list-none items-center gap-2">
                {n.isPinned ? <LuPin aria-label={en ? "Pinned" : "고정"} className="size-4 text-steel-ink" /> : <span className="text-steel-ink">•</span>}
                <span className="text-xs font-semibold text-steel-ink">{en ? "Notice" : "공지"}</span>
                <span className="font-medium">{n.title}</span>
                <span className="ml-auto shrink-0 text-xs text-subtle">{formatDate(n.publishedAt, locale)}</span>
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
function PostCard({ post, locale }: { post: BriefingPost; locale: Locale }) {
  const en = locale === "en";
  const kind = KIND[post.kind];
  const long = post.body.length > 220;
  return (
    <li id={`post-${post.id}`} className="scroll-mt-24 rounded-2xl bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: kind.color }} />
        <span className="font-semibold" style={{ color: kind.color }}>{en ? kind.en : kind.label}</span>
        {post.isPinned && <LuPin aria-label={en ? "Pinned" : "고정"} className="size-3.5 text-subtle" />}
        <span className="ml-auto text-subtle">{formatDate(post.publishedAt, locale)}</span>
      </div>
      <h3 className="mt-2.5 text-lg font-bold leading-snug break-keep">{post.title}</h3>
      {long ? (
        <details className="group mt-2">
          <summary className="cursor-pointer list-none text-sm leading-relaxed text-muted">
            <span className="group-open:hidden">
              {post.body.slice(0, 200)}… <span className="font-semibold text-jade-ink">{en ? "Read more" : "더 읽기"}</span>
            </span>
          </summary>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{post.body}</p>
        </details>
      ) : (
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">{post.body}</p>
      )}
      {post.case && (
        <Link href={`/cases/${post.case.slug}`} className="mt-3 inline-block text-sm text-brand-fg transition-opacity hover:opacity-70">
          {en ? `Open the case file: ${post.case.title}` : `${post.case.title} 사건 파일 보기`}
        </Link>
      )}
    </li>
  );
}

/** 사건 기록실과 같게 중국은 기타로 합쳐 셈 */
function countryCounts(rows: { key: Country; count: number }[]) {
  const merged = new Map<Country, number>();
  for (const r of rows) {
    const k = caseRoomCountry(r.key);
    merged.set(k, (merged.get(k) ?? 0) + r.count);
  }
  // 기타는 맨 뒤, 나머지는 많은 순
  return [...merged.entries()].sort(([a, x], [b, y]) => (a === "OTHER" ? 1 : b === "OTHER" ? -1 : y - x));
}

function CaseStats({ stats, embedded = false, locale }: { stats: Briefing["stats"]; embedded?: boolean; locale: Locale }) {
  const en = locale === "en";
  const L = caseLabels(locale);
  const max = Math.max(1, ...stats.byCategory.map((c) => c.count));
  return (
    <section aria-labelledby="case-mix-title" className={embedded ? "" : "rounded-xl border border-line bg-surface p-5"}>
      <h3 id="case-mix-title" className="font-semibold">{en ? "Which cases are most common?" : "어떤 사건이 많을까요?"}</h3>
      <p className="mt-1 text-xs text-subtle">{en ? `Based on ${stats.total} published case files` : `공개된 사건 파일 ${stats.total}건 기준`}</p>
      <ul className="mt-4 space-y-2.5">
        {stats.byCategory.map((c) => (
          <li key={c.key} className="text-sm">
            <div className="flex justify-between">
              <span>{L.category[c.key]}</span>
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
          const stamp = stampOfKey(s.key, locale);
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
        {countryCounts(stats.byCountry).map(([k, n]) => `${L.country[k]} ${n}`).join(" · ")}
      </p>
    </section>
  );
}
