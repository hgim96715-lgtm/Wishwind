import { TrafficLinks } from "@/components/admin/TrafficLinks";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ThisDevice } from "@/components/admin/ThisDevice";
import { DailyTrafficChart } from "@/components/admin/DailyTrafficChart";
import { AnalyticsTabs } from "@/components/admin/AnalyticsTabs";
import { AnalysisNav } from "@/components/admin/AnalysisNav";
import { Card, ErrorBox, FilterTabs, PageTitle, SectionLabel, Skeleton } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { Analytics } from "@/lib/admin/types";

export const metadata: Metadata = { title: "방문자 분석" };

const ROOM_LABEL: Record<string, string> = {
  home: "홈",
  cases: "사건 기록실",
  missing: "실종자들의 정원",
  briefing: "바람 브리핑",
  contact: "문의하기",
  changes: "알고 계셨나요?",
  help: "도움받는 곳",
};

export default function AnalyticsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <>
      <PageTitle
        title="방문자 분석"
        description="쿠키 없이 하루 단위로 방문을 추정합니다. IP와 브라우저 정보는 원문을 저장하지 않고, 날마다 바뀌는 해시만 남깁니다."
      />
      <AnalysisNav current="analytics" />
      <Suspense fallback={<div className="mb-4 min-h-20" aria-hidden />}>
        <ThisDevice />
      </Suspense>
      <AnalyticsTabs current="traffic" />
      <Suspense fallback={<Skeleton />}>
        {searchParams.then((sp) => {
          const days = ["1", "7", "90"].includes(String(sp.days)) ? Number(sp.days) : 30;
          return (
            <>
              <FilterTabs
                current={String(days)}
                items={[1, 7, 30, 90].map((d) => ({ key: String(d), label: d === 1 ? "오늘" : `${d}일`, href: `/admin/analytics?days=${d}` }))}
              />
              <Suspense key={days} fallback={<Skeleton />}>
                <Report days={days} />
              </Suspense>
            </>
          );
        })}
      </Suspense>
    </>
  );
}

function Number_({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="admin-paper-card flex flex-col p-4 sm:p-5">
      <p className="text-xs font-semibold text-muted break-keep sm:text-[13px]">{label}</p>
      <p className="mt-auto pt-2 font-display text-[2rem] font-extrabold leading-none tabular-nums sm:text-4xl">
        {typeof value === "number" ? value.toLocaleString("ko-KR") : value}
      </p>
      {hint && <p className="mt-1.5 text-[11px] leading-4 text-subtle break-keep">{hint}</p>}
    </div>
  );
}

/** 막대 길이 = 값/최댓값. 숫자를 함께 적어 색에만 의존하지 않음 */
function Bars({ rows, unit = "번" }: { rows: { label: string; value: number; sub?: string; title?: string }[]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.title ?? r.label} className="text-sm">
          <div className="flex justify-between gap-3">
            <span className="truncate" title={r.title}>{r.label}</span>
            <span className="shrink-0 tabular-nums text-muted">
              {r.value.toLocaleString("ko-KR")}
              {unit}
              {r.sub && <span className="ml-1 text-xs text-subtle">· {r.sub}</span>}
            </span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-line/60">
            <div className="h-1.5 rounded-full bg-steel" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** 24개의 가는 막대 대신 3시간 단위로 묶어 값과 차이를 함께 읽을 수 있게 표시 */
function HourlyChart({ hourly }: { hourly: Analytics["hourly"] }) {
  const groups = Array.from({ length: 8 }, (_, index) => {
    const start = index * 3;
    return {
      label: `${start}–${start + 2}시`,
      views: hourly.filter((h) => h.hour >= start && h.hour < start + 3).reduce((sum, h) => sum + h.views, 0),
    };
  });
  const max = Math.max(1, ...groups.map((h) => h.views));
  const peak = groups.reduce((best, group) => (group.views > best.views ? group : best), groups[0]);

  return (
    <div>
      <p className="mb-4 rounded-lg bg-background/60 px-4 py-3 text-sm">
        <span className="text-subtle">가장 많이 보는 시간</span>{" "}
        <strong className="ml-1 tabular-nums">{peak.views > 0 ? `${peak.label} · ${peak.views.toLocaleString("ko-KR")}번` : "아직 없음"}</strong>
      </p>
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2" role="img" aria-label="3시간대별 조회수 막대 그래프">
        {groups.map((h) => (
          <div key={h.label} className="grid grid-cols-[3.5rem_minmax(0,1fr)_2.5rem] items-center gap-2 text-sm" title={`${h.label} · 조회 ${h.views}번`}>
            <span className="text-xs tabular-nums text-muted">{h.label}</span>
            <div className="h-2.5 overflow-hidden rounded-full bg-line/60">
              <div
                className={`h-full rounded-full ${h === peak && h.views > 0 ? "bg-brand" : "bg-jade-deep"}`}
                style={{ width: `${(h.views / max) * 100}%`, minWidth: h.views ? 3 : 0 }}
              />
            </div>
            <strong className="text-right text-xs tabular-nums">{h.views.toLocaleString("ko-KR")}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

const SOURCE_LABEL: Record<keyof Analytics["sources"], string> = {
  search: "검색 (구글·네이버 등)",
  sns: "SNS (인스타그램 등)",
  direct: "직접 들어옴 (주소 입력·즐겨찾기·메신저 링크)",
  other: "다른 사이트의 링크",
};

/** 검색 등록 관리 사이트 (사이트 주소가 등록된 계정으로 로그인해야 열림) */
const SEARCH_CONSOLES = [
  {
    name: "구글 서치 콘솔",
    href: "https://search.google.com/search-console?resource_id=https%3A%2F%2Fwishwind.org%2F",
    hint: "색인 현황, 검색어, 'URL 검사'로 색인 생성 요청",
  },
  {
    name: "네이버 서치어드바이저",
    href: "https://searchadvisor.naver.com/console/board",
    hint: "사이트맵 제출, '웹 페이지 수집' 요청, 검색 노출 현황",
  },
];

function countryName(code: string | null) {
  if (!code) return "국가 확인 안 됨";
  try { return new Intl.DisplayNames(["ko"], { type: "region" }).of(code) ?? code; } catch { return code; }
}

const OS_LABEL: Record<string, string> = { ios: "iOS", android: "안드로이드", windows: "윈도우", mac: "맥", linux: "리눅스", chromeos: "크롬OS" };
const DEVICE_LABEL: Record<string, string> = { mobile: "휴대폰", tablet: "태블릿", pc: "PC" };

function langName(code: string | null) {
  if (!code) return null;
  try { return new Intl.DisplayNames(["ko"], { type: "language" }).of(code) ?? code; } catch { return code; }
}

function Journeys({ journeys, periodLabel }: { journeys: Analytics["journeys"]; periodLabel: string }) {
  const time = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
  return (
    <Card>
      <h2 className="text-base font-semibold">방문 기록 · 기기별로 연 페이지 순서</h2>
      <p className="mt-2 text-xs leading-5 text-muted">{periodLabel} · 최근 80건. 한 줄이 하루 단위 기기·접속 환경 한 건입니다. 브라우저 언어·기기는 기능 추가 이후 방문부터 보입니다. 사람을 특정하는 정보는 저장하지 않습니다.</p>
      {journeys?.length ? (
        <ol className="mt-4 space-y-2">
          {journeys.map((j, i) => {
            const meta = [countryName(j.country), langName(j.lang) && `브라우저 ${langName(j.lang)}`, j.device && DEVICE_LABEL[j.device], j.os && OS_LABEL[j.os]].filter(Boolean);
            const sameMinute = time(j.firstAt) === time(j.lastAt);
            return (
              <li key={i} className="rounded-lg border border-line bg-background/40 p-3">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                  <span className="font-semibold tabular-nums text-foreground">{time(j.firstAt)}{sameMinute ? "" : ` – ${time(j.lastAt).split(" ").pop()}`}</span>
                  <span>{meta.join(" · ")}</span>
                  <span className="rounded-full bg-surface px-2 py-0.5">{j.source}</span>
                  <span>조회 {j.views}회</span>
                </p>
                <p className="mt-2 text-sm leading-6 break-keep">
                  {j.pages.map((p, k) => (
                    <span key={k}>{k > 0 && <span aria-hidden className="mx-1.5 text-muted">→</span>}{p.label}{p.en && <span className="ml-1 rounded bg-surface px-1 text-[11px] font-semibold text-muted">EN</span>}</span>
                  ))}
                  {j.views > j.pages.length && <span className="ml-1.5 text-muted">… 외 {j.views - j.pages.length}회</span>}
                </p>
              </li>
            );
          })}
        </ol>
      ) : <p className="mt-4 text-sm text-muted">아직 기록이 없습니다.</p>}
    </Card>
  );
}

function safeDecode(path: string) {
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

async function Report({ days }: { days: number }) {
  let a: Analytics;
  try {
    a = await adminGet<Analytics>(`/analytics?days=${days}`);
  } catch (error) {
    if (error instanceof AdminApiError) return <ErrorBox message={error.message} />;
    throw error;
  }
  const p = a.participation;
  const sourceTotal = Object.values(a.sources).reduce((n, v) => n + v, 0);
  const recentViews = a.daily.slice(-7).reduce((sum, row) => sum + row.views, 0);
  const previousViews = a.daily.slice(-14, -7).reduce((sum, row) => sum + row.views, 0);
  const trend = previousViews > 0 ? Math.round(((recentViews - previousViews) / previousViews) * 100) : null;
  const discoveryVisitors = a.sources.search + a.sources.sns + a.sources.other;
  const directShare = sourceTotal > 0 ? Math.round((a.sources.direct / sourceTotal) * 100) : 0;
  const periodLabel = days === 1 ? "오늘" : `최근 ${days}일`;
  const participationTotal = p.answers + p.questions + p.votes + p.remembers + p.inquiries + p.feedback;

  return (
    <div className="space-y-6">
      <SectionLabel>한눈에</SectionLabel>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Number_ label="오늘 방문자 (명)" value={a.today.visitors} hint="기기·접속 환경 기준 추정치" />
        <Number_ label={`${periodLabel} 페이지 조회 (번)`} value={a.totals.views} hint="페이지를 연 횟수 합계" />
        {days !== 1 && <Number_ label={`${periodLabel} 방문자 (명)`} value={a.totals.visitorDays} hint="기기·접속 환경 기준 추정치 · 다른 날에는 다시 셈" />}
        {days !== 1 && <Number_
          label="하루 평균 방문자 (명)"
          value={(a.totals.visitorDays / Math.max(1, days)).toLocaleString("ko-KR", { maximumFractionDigits: 1 })}
          hint="선택한 기간의 일평균"
        />}
      </div>
      <Card>
        <h2 className="text-base font-semibold">{periodLabel}, 방문자가 살펴본 흐름</h2>
        <p className="mt-1 text-xs leading-5 text-muted">방문은 하루 단위 기기·접속 환경의 추정치입니다. 같은 사람이 다른 기기나 환경을 쓰면 다르게 셀 수 있습니다.</p>
        <div className="mt-4 grid min-w-0 gap-3 lg:grid-cols-3">
          <div className="min-w-0 rounded-lg border border-line/80 bg-background/50 p-4">
            <p className="text-xs text-muted">어디에서 왔나</p>
            <p className="mt-2 break-words text-sm leading-6 [overflow-wrap:anywhere]">{a.bounceBySource?.length ? a.bounceBySource.slice(0, 3).map((row) => `${row.host} ${row.visitors}명`).join(" · ") : "확인된 방문이 없습니다."}</p>
          </div>
          <div className="min-w-0 rounded-lg border border-line/80 bg-background/50 p-4">
            <p className="text-xs text-muted">처음 열린 페이지</p>
            <p className="mt-2 break-words text-sm leading-6 [overflow-wrap:anywhere]">{a.landing.length ? a.landing.slice(0, 3).map((row) => `${row.label} ${row.visitors}명`).join(" · ") : "확인된 방문이 없습니다."}</p>
          </div>
          <div className="min-w-0 rounded-lg border border-line/80 bg-background/50 p-4">
            <p className="text-xs text-muted">사건 상세 조회</p>
            <p className="mt-2 break-words text-sm leading-6 [overflow-wrap:anywhere]">{a.topCases.length ? a.topCases.slice(0, 3).map((row) => `${row.label.replace(/^사건 기록실 · /, "")} ${row.views}회`).join(" · ") : "기록된 사건 상세 조회가 없습니다."}</p>
          </div>
        </div>
        <p className="mt-4 text-xs leading-5 text-muted">출처가 전달되지 않으면 유입 경로를 알 수 없으며, 기록이 없다고 실제 열람이 없었다고 단정할 수 없습니다. 이전 파일 형태 열람은 누락됐을 수 있습니다.</p>
        {a.totals.visitorDays < 30 && <p className="mt-2 text-xs leading-5 text-muted">방문 기록이 적어 비율이나 순위가 한두 번의 방문에도 크게 바뀔 수 있습니다. 여러 날의 흐름을 함께 살펴보세요.</p>}
      </Card>
      <Card>
        <div className="mb-4">
          <h2 className="text-sm font-semibold">분석 요약</h2>
          <p className="mt-1 text-xs text-subtle">단순 합계보다 지금 바뀌고 있는 부분을 먼저 보여 줍니다.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-line/80 bg-background/50 p-4">
            <p className="text-xs text-subtle">{days === 1 ? "오늘 조회 흐름" : "최근 7일 조회 흐름"}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {days >= 14
                ? trend === null
                  ? recentViews > 0 ? "새 방문 발생" : "변화 없음"
                  : `${trend > 0 ? "+" : ""}${trend}%`
                : `${recentViews.toLocaleString("ko-KR")}번`}
            </p>
            <p className="mt-1 text-xs leading-5 text-muted">
              {days >= 14
                ? `이전 7일 ${previousViews.toLocaleString("ko-KR")}번 → 최근 ${recentViews.toLocaleString("ko-KR")}번`
                : "조회 기간 전체의 페이지 조회"}
            </p>
          </div>
          <div className="rounded-lg border border-line/80 bg-background/50 p-4">
            <p className="text-xs text-subtle">검색·SNS·외부 유입</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{discoveryVisitors.toLocaleString("ko-KR")}명</p>
            <p className="mt-1 text-xs leading-5 text-muted">
              검색·SNS·외부 사이트 유입 합계 · 직접 유입 {directShare}%
            </p>
          </div>
          <Link href={`/admin/analytics/engagement?days=${days}`} className="rounded-lg border border-line/80 bg-background/50 p-4 transition-colors hover:border-foreground/30">
            <p className="text-xs text-subtle">사이트 안에서 한 참여</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{participationTotal.toLocaleString("ko-KR")}건</p>
            <p className="mt-1 text-xs leading-5 text-muted">형량 의견·수사 노트·실종자들의 정원 응원·문의·의견 합계</p>
          </Link>
        </div>
      </Card>
      <Card>
        <h2 className="mb-1 text-base font-semibold">방문 흐름</h2>
        <p className="mb-4 text-xs text-muted">{periodLabel} · 날짜별 방문자와 페이지 조회</p>
        <DailyTrafficChart daily={a.daily} />
      </Card>
      <SectionLabel>어디서 왔나</SectionLabel>
      <Card>
        <h2 className="text-base font-semibold">인스타그램·페이스북·스레드·X·유튜브 유입</h2>
        <p className="mt-1 text-xs leading-5 text-muted">{periodLabel} 하루 단위로 처음 확인된 유입 경로입니다. 같은 사람이 다른 날 방문하면 다시 집계되며, 출처가 전달되지 않은 방문은 구분할 수 없습니다.</p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          <Number_ label="인스타그램" value={a.socialChannels ? `${a.socialChannels.instagram.toLocaleString("ko-KR")}명` : "확인 중"} />
          <Number_ label="페이스북" value={a.socialChannels?.facebook == null ? "확인 중" : `${a.socialChannels.facebook.toLocaleString("ko-KR")}명`} />
          <Number_ label="스레드" value={a.socialChannels?.threads == null ? "확인 중" : `${a.socialChannels.threads.toLocaleString("ko-KR")}명`} />
          <Number_ label="X (구 트위터)" value={a.socialChannels?.x == null ? "확인 중" : `${a.socialChannels.x.toLocaleString("ko-KR")}명`} />
          <Number_ label="유튜브" value={a.socialChannels ? `${(a.socialChannels.youtube + a.socialChannels.youtubeShorts).toLocaleString("ko-KR")}명` : "확인 중"} hint="기존 쇼츠 링크 포함" />
        </div>
        <TrafficLinks />
      </Card>
        <Card>
          <h2 className="text-base font-semibold">유입 분석 · 어디에서 와서 무엇을 봤나</h2>
          <p className="mt-2 text-xs leading-5 text-muted">{periodLabel} · 유입 건수는 하루 단위 기기·접속 환경 기준입니다. 같은 기기가 다른 날 방문하면 다시 셉니다. 실제 방문 종료나 방문 순서는 알 수 없습니다.</p>
          <p className="mt-2 text-xs leading-5 text-muted">연결 주소만 기록된 경우 실제 페이지 열람은 확인할 수 없습니다. 기록이 없다는 것은 보지 않았다는 뜻이 아닙니다.</p>
          <div className="mt-5 grid gap-4 xl:grid-cols-2">
            {a.bounceBySource?.map((source) => {
              const pages = a.sourcePages?.find((row) => row.host === source.host)?.pages ?? [];
              const actualPages = pages.filter((page) => !["/ig", "/fb", "/threads", "/x", "/yt"].includes(page.path));
              const otherSingle = Math.max(0, source.single - source.homeOnly);
              const unknown = source.unknown;
              const multiple = source.multiple;
              return <section key={source.host} className="min-w-0 rounded-xl border border-line bg-background/40 p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="break-all font-semibold">{source.host}</h3><span className="text-sm font-semibold tabular-nums">유입 {source.visitors.toLocaleString("ko-KR")}건</span></div>
                {unknown == null || multiple == null ? <p className="mt-3 text-xs text-muted">상세 집계는 API 업데이트 후 표시됩니다.</p> : <>
                  <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-line/50" aria-hidden>
                    {[[source.homeOnly, "bg-jade-deep"], [otherSingle, "bg-steel"], [multiple, "bg-brand"], [unknown, "bg-subtle"]].map(([value, color], i) => <span key={i} className={String(color)} style={{ width: `${Number(value) / source.visitors * 100}%` }} />)}
                  </div>
                  <p className="mt-3 text-xs leading-5 text-muted">같은 날 같은 기기에서 확인된 페이지를 기준으로 나눴습니다.</p>
                  <dl className="mt-3 space-y-3 text-sm">
                    <div className="flex items-start justify-between gap-4"><div><dt>홈 한 페이지만 확인</dt><dd className="mt-0.5 text-xs leading-5 text-muted">홈을 열었고 다른 페이지는 기록되지 않음</dd></div><dd className="shrink-0 font-semibold tabular-nums">{source.homeOnly}건</dd></div>
                    <div className="flex items-start justify-between gap-4"><div><dt>홈이 아닌 한 페이지만 확인</dt><dd className="mt-0.5 text-xs leading-5 text-muted">사건 기록실 등 한 페이지만 기록됨</dd></div><dd className="shrink-0 font-semibold tabular-nums">{otherSingle}건</dd></div>
                    <div className="flex items-start justify-between gap-4"><div><dt>두 페이지 이상 확인</dt><dd className="mt-0.5 text-xs leading-5 text-muted">서로 다른 페이지를 둘 이상 연 기록이 있음</dd></div><dd className="shrink-0 font-semibold tabular-nums">{multiple}건</dd></div>
                    <div className="flex items-start justify-between gap-4"><div><dt>연 페이지 확인 불가</dt><dd className="mt-0.5 text-xs leading-5 text-muted">연결 링크만 기록돼 실제로 본 페이지는 알 수 없음</dd></div><dd className="shrink-0 font-semibold tabular-nums">{unknown}건</dd></div>
                  </dl>
                </>}
                <details className="mt-4 border-t border-line pt-3"><summary className="cursor-pointer text-sm font-semibold text-jade-ink">기록된 페이지 보기 · {actualPages.length}개</summary>
                  <p className="mt-2 text-xs leading-5 text-muted">유입 건수는 해당 페이지가 기록된 기기·일 수, 조회 횟수는 페이지를 연 총 횟수입니다.</p>
                  {actualPages.length ? <ul className="mt-3 max-h-64 space-y-3 overflow-y-auto pr-1">{actualPages.map((page) => <li key={page.path} className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm"><span className="min-w-0 break-words">{page.label}</span><span className="shrink-0 text-xs tabular-nums text-muted">유입 {page.visitors}건 · 조회 {page.views}회</span></li>)}</ul> : <p className="mt-2 text-sm text-muted">실제 페이지 열람 기록이 없습니다.</p>}
                </details>
              </section>;
            })}
            {!a.bounceBySource?.length && <p className="text-sm text-subtle">아직 기록이 없습니다.</p>}
          </div>
          <p className="mt-4 text-xs leading-5 text-muted">한 기기가 여러 페이지를 볼 수 있어 페이지별 건수를 더하면 유입 건수보다 클 수 있습니다. 영상별 유입은 영상마다 구분된 링크가 있어야 확인할 수 있습니다.</p>
          <details className="mt-5 border-t border-line pt-4"><summary className="cursor-pointer text-sm font-semibold">유입 유형과 참조 사이트 자세히 보기</summary>
            <div className="mt-4 grid gap-6 lg:grid-cols-2"><div><h3 className="mb-3 text-xs font-semibold text-muted">처음 들어온 방식</h3><Bars unit="건" rows={(Object.keys(SOURCE_LABEL) as (keyof Analytics["sources"])[]).map((k) => ({label: SOURCE_LABEL[k], value: a.sources[k], sub: sourceTotal ? `${Math.round(a.sources[k] / sourceTotal * 100)}%` : "0%"}))} /></div><div><h3 className="mb-3 text-xs font-semibold text-muted">참조 사이트 · 페이지 조회 기준</h3>{a.referrers.length ? <Bars rows={a.referrers.map((r) => ({ label: r.host, value: r.views }))} /> : <p className="text-sm text-subtle">기록이 없습니다.</p>}</div></div>
          </details>
        </Card>
      <SectionLabel>누가 무엇을 봤나</SectionLabel>
      <Card>
        <h2 className="text-base font-semibold">어느 나라에서 찾아왔나</h2>
        <p className="mt-2 text-xs leading-5 text-muted">{periodLabel} · 접속 IP로 추정한 국가이며 VPN 등으로 실제 위치와 다를 수 있습니다. 기능 추가 전 기록은 국가 확인 안 됨으로 표시됩니다.</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div><h3 className="mb-3 text-sm font-semibold">국가별 페이지 이용</h3>
            {a.countries?.length ? <div className="space-y-2">{a.countries.map((c) => {
              const pages = c.country ? (a.countryPages ?? []).filter((p) => p.country === c.country) : [];
              return <details key={c.country ?? "unknown"} className="rounded-lg border border-line bg-background/40 p-3"><summary className="cursor-pointer text-sm font-semibold">{countryName(c.country)} · 기기·일 {c.visitors}건 · 페이지 조회 {c.views}회</summary>
                {c.country ? <ul className="mt-3 max-h-60 space-y-2 overflow-y-auto">{pages.map((p) => <li key={p.path} className="flex flex-wrap justify-between gap-x-3 text-sm"><span>{p.label}</span><span className="text-xs text-muted">기기·일 {p.visitors}건 · 조회 {p.views}회</span></li>)}</ul> : <p className="mt-2 text-xs text-muted">이전 기록 또는 국가를 확인하지 못한 방문입니다.</p>}
              </details>;
            })}</div> : <p className="text-sm text-muted">아직 기록이 없습니다.</p>}
          </div>
          <div className="space-y-4">
          <div className="rounded-lg border border-line bg-background/40 p-4"><h3 className="text-sm font-semibold">영어로 전환</h3><p className="mt-2 text-2xl font-bold tabular-nums">{a.languageSwitches?.find((row) => row.language === "en")?.switches ?? 0}회</p><p className="mt-2 text-xs leading-5 text-muted">영어 전환 버튼을 누른 횟수입니다. 같은 사람이 여러 번 누를 수 있으며, 저장된 영어 설정으로 다시 방문한 경우는 포함하지 않습니다. 기능 추가 이후부터 기록됩니다.</p></div>
          <div className="rounded-lg border border-line bg-background/40 p-4"><h3 className="text-sm font-semibold">응원하기 누름</h3><p className="mt-2 text-2xl font-bold tabular-nums">{a.supportClicks?.total ?? 0}건</p>
            {a.supportClicks?.pages.length ? <ul className="mt-3 max-h-40 space-y-1 overflow-y-auto text-sm">{a.supportClicks.pages.map((p) => <li key={p.path} className="flex justify-between gap-3"><span className="min-w-0 truncate">{p.label}</span><span className="shrink-0 text-xs text-muted tabular-nums">{p.clicks}건</span></li>)}</ul> : null}
            <p className="mt-2 text-xs leading-5 text-muted">응원 카드의 버튼을 누른 사람 수입니다. 같은 사람이 같은 날 같은 페이지에서 여러 번 눌러도 1건으로 셉니다. 실제 후원 여부는 알 수 없습니다. 기능 추가 이후부터 기록됩니다.</p></div>
          </div>
        </div>
        <p className="mt-4 text-xs leading-5 text-muted">기기·일은 하루 단위 기기·접속 환경의 추정치입니다. 같은 사람도 다른 날이나 다른 기기에서는 다시 셉니다. 국가와 사용하는 언어가 같다고 단정할 수 없습니다.</p>
      </Card>
      <Journeys journeys={a.journeys} periodLabel={periodLabel} />
      <SectionLabel>페이지·시간대</SectionLabel>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-1 text-sm font-semibold">처음 연 페이지</h2>
          <p className="mb-4 text-xs text-subtle">사람들이 가장 먼저 만나는 곳입니다. 첫 화면에서 다른 페이지로 이동하기 쉬운지 살펴볼 수 있습니다.</p>
          {a.landing.length ? (
            <Bars unit="명" rows={a.landing.map((r) => ({ label: r.label, value: r.visitors, title: safeDecode(r.path) }))} />
          ) : (
            <p className="text-sm text-subtle">아직 기록이 없습니다.</p>
          )}
        </Card>
        <Card>
          <h2 className="mb-1 text-sm font-semibold">시간대별 방문</h2>
          <p className="mb-4 text-xs text-subtle">한국 시간 기준 페이지 조회입니다. 표본이 적을 때는 게시 시간의 효과를 판단하기 어렵습니다.</p>
          <HourlyChart hourly={a.hourly} />
        </Card>
        <Card>
          <h2 className="mb-1 text-sm font-semibold">검색 등록 관리</h2>
          <p className="mb-3 text-xs text-subtle">검색에 잘 나오려면 이곳에서 색인·수집을 요청하고 결과를 확인합니다.</p>
          <ul className="space-y-3 text-sm">
            {SEARCH_CONSOLES.map((c) => (
              <li key={c.name}>
                <a href={c.href} target="_blank" rel="noreferrer noopener" className="font-medium text-jade-ink transition-opacity hover:opacity-70">
                  {c.name}
                </a>
                <p className="text-xs text-subtle">{c.hint}</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-1 text-sm font-semibold">방별 조회수</h2>
          <p className="mb-4 text-xs leading-5 text-subtle">{periodLabel} · 각 방의 목록과 상세 페이지를 연 횟수 합계입니다. 관리자 방문 제외가 설정된 브라우저는 집계하지 않습니다.</p>
          <Bars rows={Object.entries(ROOM_LABEL).map(([room, label]) => ({ label, value: a.rooms.find((r) => r.room === room)?.views ?? 0 }))} />
          <p className="mt-3 text-xs leading-5 text-subtle">0회는 기록된 조회가 없다는 뜻이며 실제 방문이 없었다고 확정할 수 없습니다. 연결 실패 등으로 기록이 누락될 수 있습니다.</p>
        </Card>
        <Card>
          <h2 className="mb-1 text-sm font-semibold">많이 본 페이지</h2>
          <p className="mb-4 text-xs text-subtle">사건 상세를 제외한 상위 15개 페이지 · 조회 횟수와 일별 기기 추정 수입니다. 사건 상세는 아래에서 따로 표시합니다.</p>
          {a.topPaths.length ? (
            <Bars rows={a.topPaths.map((r) => ({ label: r.label, value: r.views, sub: `${r.visitors}명`, title: safeDecode(r.path) }))} />
          ) : (
            <p className="text-sm text-subtle">아직 기록이 없습니다.</p>
          )}
        </Card>
        <Card>
          <h2 className="mb-1 text-sm font-semibold">많이 본 사건</h2>
          <p className="mb-4 text-xs text-subtle">사건 상세 상위 10개 · 연 횟수와 일별 기기 추정 수입니다. 이전 파일 형태 열람이나 연결 실패는 누락됐을 수 있습니다.</p>
          {a.topCases.length ? (
            <Bars
              rows={a.topCases.map((r) => ({
                label: r.label.replace(/^사건 기록실 · /, ""),
                value: r.views,
                sub: `${r.visitors}명`,
                title: safeDecode(r.path),
              }))}
            />
          ) : (
            <p className="text-sm text-subtle">아직 기록이 없습니다.</p>
          )}
        </Card>
      </div>
      <Card>
        <h2 className="mb-1 text-sm font-semibold">사건별 머문 시간·끝까지 읽은 비율</h2>
        <p className="mb-4 text-xs text-subtle">사건을 연 방문자 중 30초 넘게 머문 사람, 글의 90%까지 내려간 사람의 비율입니다. 사람별 기록은 남기지 않고 사건별 개수만 셉니다. 집계를 시작한 뒤의 방문부터 반영됩니다.</p>
        {a.engagement?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-subtle">
                  <th className="py-1 pr-3 font-medium">사건</th>
                  <th className="py-1 pr-3 text-right font-medium">방문자</th>
                  <th className="py-1 pr-3 text-right font-medium">30초 이상</th>
                  <th className="py-1 text-right font-medium">90%까지 읽음</th>
                </tr>
              </thead>
              <tbody>
                {a.engagement.map((r) => (
                  <tr key={r.path} className="border-t border-line">
                    <td className="py-1.5 pr-3" title={safeDecode(r.path)}>{r.label}</td>
                    <td className="py-1.5 pr-3 text-right tabular-nums">{r.visitors}명{r.visitors < 10 && <span className="ml-1 text-xs text-subtle">표본 적음</span>}</td>
                    <td className="py-1.5 pr-3 text-right tabular-nums">{Math.round((r.dwell / r.visitors) * 100)}% <span className="text-subtle">({r.dwell})</span></td>
                    <td className="py-1.5 text-right tabular-nums">{Math.round((r.scroll / r.visitors) * 100)}% <span className="text-subtle">({r.scroll})</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-subtle">아직 기록이 없습니다.</p>
        )}
      </Card>
    </div>
  );
}
