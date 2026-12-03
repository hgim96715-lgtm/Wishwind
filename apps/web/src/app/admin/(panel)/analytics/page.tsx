import { TrafficLinks } from "@/components/admin/TrafficLinks";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ThisDevice } from "@/components/admin/ThisDevice";
import { DailyTrafficChart } from "@/components/admin/DailyTrafficChart";
import { AnalyticsTabs } from "@/components/admin/AnalyticsTabs";
import { AnalysisNav } from "@/components/admin/AnalysisNav";
import { Card, ErrorBox, FilterTabs, PageTitle, Skeleton } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { Analytics } from "@/lib/admin/types";

export const metadata: Metadata = { title: "방문자 분석" };

const ROOM_LABEL: Record<string, string> = {
  home: "홈",
  cases: "사건방",
  missing: "실종자들의 정원",
  briefing: "브리핑룸",
  contact: "문의하기",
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
    <div className="rounded-xl border border-line bg-surface p-5 shadow-sm">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="mt-2 text-3xl font-bold tabular-nums sm:text-4xl">
        {typeof value === "number" ? value.toLocaleString("ko-KR") : value}
      </p>
      {hint && <p className="mt-1 text-xs text-subtle">{hint}</p>}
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
    href: "https://search.google.com/search-console?resource_id=https%3A%2F%2Fwishwind.vercel.app%2F",
    hint: "색인 현황, 검색어, 'URL 검사'로 색인 생성 요청",
  },
  {
    name: "네이버 서치어드바이저",
    href: "https://searchadvisor.naver.com/console/board",
    hint: "사이트맵 제출, '웹 페이지 수집' 요청, 검색 노출 현황",
  },
];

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
  const participationTotal = p.answers + p.questions + p.votes + p.clouds + p.remembers + p.inquiries + p.feedback;

  return (
    <div className="space-y-6">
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
            <p className="mt-2 break-words text-sm leading-6 [overflow-wrap:anywhere]">{a.topCases.length ? a.topCases.slice(0, 3).map((row) => `${row.label.replace(/^사건방 · /, "")} ${row.views}회`).join(" · ") : "기록된 사건 상세 조회가 없습니다."}</p>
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
        <h2 className="text-base font-semibold">인스타그램·페이스북·스레드·유튜브 유입</h2>
        <p className="mt-1 text-xs leading-5 text-muted">{periodLabel} 하루 단위로 처음 확인된 유입 경로입니다. 같은 사람이 다른 날 방문하면 다시 집계되며, 출처가 전달되지 않은 방문은 구분할 수 없습니다.</p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          <Number_ label="인스타그램" value={a.socialChannels ? `${a.socialChannels.instagram.toLocaleString("ko-KR")}명` : "확인 중"} />
          <Number_ label="페이스북" value={a.socialChannels?.facebook == null ? "확인 중" : `${a.socialChannels.facebook.toLocaleString("ko-KR")}명`} />
          <Number_ label="스레드" value={a.socialChannels?.threads == null ? "확인 중" : `${a.socialChannels.threads.toLocaleString("ko-KR")}명`} />
          <Number_ label="유튜브" value={a.socialChannels ? `${(a.socialChannels.youtube + a.socialChannels.youtubeShorts).toLocaleString("ko-KR")}명` : "확인 중"} hint="기존 쇼츠 링크 포함" />
        </div>
        <TrafficLinks />
      </Card>
      <Card>
        <h2 className="mb-1 text-base font-semibold">방문 흐름</h2>
        <p className="mb-4 text-xs text-muted">{periodLabel} · 날짜별 방문자와 페이지 조회</p>
        <DailyTrafficChart daily={a.daily} />
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <h2 className="mb-1 text-sm font-semibold">유입 분석</h2>
          <p className="mb-5 text-xs leading-5 text-subtle">
            유입 유형은 방문자가 처음 들어온 방식이고, 참조 도메인은 모든 페이지 조회에서 확인된 이전 사이트입니다. 기준이 달라 숫자는 서로 같지 않을 수 있습니다.
          </p>
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
            <div>
              <h3 className="mb-1 text-xs font-semibold text-muted">처음 들어온 방식 · 방문자 기준</h3>
              <p className="mb-4 text-xs text-subtle">첫 유입 경로 기준입니다. 인스타그램 등 일부 유입은 직접 유입으로 분류될 수 있습니다.</p>
              {sourceTotal ? (
                <Bars
                  unit="명"
                  rows={(Object.keys(SOURCE_LABEL) as (keyof Analytics["sources"])[]).map((k) => ({
                    label: SOURCE_LABEL[k],
                    value: a.sources[k],
                    sub: `${Math.round((a.sources[k] / sourceTotal) * 100)}%`,
                  }))}
                />
              ) : (
                <p className="text-sm text-subtle">아직 기록이 없습니다.</p>
              )}
              <p className="mt-4 rounded-md bg-background/60 px-3 py-2 text-xs text-muted">
                하루 동안 한 페이지만 연 방문 {a.singlePageVisitors.toLocaleString("ko-KR")}건
                {sourceTotal > 0 && ` · ${Math.round((a.singlePageVisitors / sourceTotal) * 100)}%`}
              </p>
              <h3 className="mt-6 mb-1 text-xs font-semibold text-muted">들어온 곳별 페이지 이용</h3>
              <p className="mb-3 text-xs leading-5 text-subtle">
                &lsquo;한 페이지만&rsquo;은 하루 동안 한 종류의 페이지만 기록된 방문이며, &lsquo;홈만&rsquo;은 그 페이지가 홈인 경우입니다. 같은 페이지를 다시 열어도 한 페이지로 셉니다. 실제로 사이트를 떠났는지 또는 한 번의 방문에서 머문 시간은 측정하지 않습니다. 채널별 유입 확인 링크를 사용하면 출처가 전달되지 않는 경우에도 링크를 통한 방문을 구분할 수 있습니다.
              </p>
              {a.bounceBySource?.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[20rem] text-sm">
                    <thead>
                      <tr className="text-left text-xs text-subtle">
                        <th scope="col" className="pb-2 font-normal">들어온 곳</th>
                        <th scope="col" className="pb-2 text-right font-normal">방문</th>
                        <th scope="col" className="pb-2 text-right font-normal">한 페이지만</th>
                        <th scope="col" className="pb-2 text-right font-normal">홈만</th>
                      </tr>
                    </thead>
                    <tbody>
                      {a.bounceBySource.map((r) => (
                        <tr key={r.host} className="border-t border-line">
                          <th scope="row" className="max-w-[11rem] truncate py-2 pr-3 text-left font-medium" title={r.host}>{r.host}</th>
                          <td className="py-2 text-right tabular-nums">{r.visitors}</td>
                          <td className="py-2 text-right tabular-nums">
                            {r.single}명 <span className="text-xs text-subtle">({Math.round((r.single / r.visitors) * 100)}%)</span>
                          </td>
                          <td className="py-2 text-right tabular-nums">{r.homeOnly}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-subtle">아직 기록이 없습니다.</p>
              )}
              <h3 className="mt-6 mb-1 text-xs font-semibold text-muted">들어온 곳별로 살펴본 페이지</h3>
              <p className="mb-3 text-xs leading-5 text-subtle">하루 단위로 처음 확인된 유입 경로에 그날 같은 기기가 연 페이지를 묶어 표시합니다. 한 기기가 여러 페이지를 볼 수 있으며 정확한 방문 순서나 사람 수는 알 수 없습니다.</p>
              {a.sourcePages?.length ? (
                <div className="space-y-2">
                  {a.sourcePages.map((source) => (
                    <details key={source.host} className="rounded-lg border border-line bg-background/50 p-3">
                      <summary className="cursor-pointer font-medium text-foreground">{source.host} · {source.pages.length}개 페이지</summary>
                      <ul className="mt-2 max-h-72 space-y-2 overflow-y-auto pr-1">
                        {source.pages.map((page) => (
                          <li key={page.path} className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                            <span className="break-words">{page.label}</span>
                            <span className="shrink-0 text-xs text-muted">{page.visitors.toLocaleString('ko-KR')}명 · {page.views.toLocaleString('ko-KR')}회</span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ))}
                </div>
              ) : <p className="text-sm text-subtle">확인된 페이지 기록이 없습니다.</p>}
            </div>
            <div className="border-t border-line pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <h3 className="mb-1 text-xs font-semibold text-muted">참조 도메인 · 페이지 조회 기준</h3>
              <p className="mb-4 text-xs text-subtle">링크를 누르기 직전에 머물던 외부 사이트입니다. 로그인 경유 주소도 포함될 수 있습니다.</p>
              {a.referrers.length ? (
                <Bars rows={a.referrers.map((r) => ({ label: r.host, value: r.views }))} />
              ) : (
                <p className="text-sm text-subtle">외부 사이트에서 들어온 기록이 아직 없습니다.</p>
              )}
            </div>
          </div>
        </Card>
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
          <h2 className="mb-4 text-sm font-semibold">방별 조회수</h2>
          {a.rooms.length ? (
            <>
              <Bars rows={a.rooms.map((r) => ({ label: ROOM_LABEL[r.room] ?? r.room, value: r.views }))} />
              <p className="mt-3 text-xs text-subtle">숫자는 그 방의 페이지를 연 횟수입니다.</p>
            </>
          ) : (
            <p className="text-sm text-subtle">아직 기록이 없습니다.</p>
          )}
        </Card>
        <Card>
          <h2 className="mb-1 text-sm font-semibold">많이 본 페이지</h2>
          <p className="mb-4 text-xs text-subtle">페이지 조회 횟수 · 일별 기기 추정 수. 같은 기기도 다른 날에는 다시 셉니다.</p>
          {a.topPaths.length ? (
            <Bars rows={a.topPaths.map((r) => ({ label: r.label, value: r.views, sub: `${r.visitors}명`, title: safeDecode(r.path) }))} />
          ) : (
            <p className="text-sm text-subtle">아직 기록이 없습니다.</p>
          )}
        </Card>
        <Card>
          <h2 className="mb-1 text-sm font-semibold">많이 본 사건</h2>
          <p className="mb-4 text-xs text-subtle">사건 상세를 연 횟수 · 일별 기기 추정 수. 이전에 사건방에서 파일 형태로 연 기록은 누락됐을 수 있습니다.</p>
          {a.topCases.length ? (
            <Bars
              rows={a.topCases.map((r) => ({
                label: r.label.replace(/^사건방 · /, ""),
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
    </div>
  );
}
