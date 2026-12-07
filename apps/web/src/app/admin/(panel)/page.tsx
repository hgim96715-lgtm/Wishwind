import Link from "next/link";
import { LinkArrow } from "@/components/common/LinkArrow";
import { Suspense } from "react";
import { Card, ErrorBox, PageTitle, Skeleton } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { Analytics, InstagramPosts, Overview, NewsItem } from "@/lib/admin/types";

export default function AdminHome() {
  return (
    <>
      <PageTitle title="오늘의 상황판" description="처리할 일, 방문자, 자동 작업 상태를 한 판에 모았습니다. 숫자를 누르면 그 일로 바로 갑니다." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Suspense fallback={<DashboardLoading label="후속 기사" />}><FollowupAlert /></Suspense>
          <Suspense fallback={<DashboardLoading label="처리 대기 장부와 근무 일지" />}><OverviewCards /></Suspense>
        </div>
        <div className="space-y-6">
          <Suspense fallback={<DashboardLoading label="오늘의 릴스" />}><TodayReel /></Suspense>
          <Suspense fallback={<DashboardLoading label="방문자 현황" />}><VisitorCards /></Suspense>
          <Suspense fallback={<DashboardLoading label="관리실 로그인 시도" />}><LoginAttempts /></Suspense>
        </div>
      </div>
    </>
  );
}

function DashboardLoading({ label }: { label: string }) {
  return <div role="status" className="rounded-xl border border-line bg-surface p-4"><p className="mb-3 text-sm text-muted">{label} 불러오는 중입니다.</p><Skeleton /></div>;
}

async function FollowupAlert() {
  const responses = await Promise.allSettled(["kr", "foreign"].map((scope) => adminGet<{ followups: NewsItem[] }>(`/news?status=NEW&scope=${scope}`)));
  const items = responses.flatMap((response) => response.status === "fulfilled" ? response.value.followups : []);
  if (responses.some((response) => response.status === "rejected")) return <p className="rounded-xl border border-line p-4 text-sm text-muted">후속 기사 알림을 모두 불러오지 못했습니다. 새 뉴스 확인에서 다시 확인해 주세요.</p>;
  if (items.length === 0) return null;
  return (
    <Link href="/admin/news" className="group flex items-start gap-4 rounded-2xl border border-[var(--wait)]/40 bg-[var(--wait)]/10 p-4 transition-colors hover:border-[var(--wait)] sm:p-5">
      <span className="ad-stamp mt-0.5 shrink-0 text-[var(--wait)]">속보</span>
      <span className="min-w-0">
        <span className="block font-semibold">사건 후속 기사 {items.length}건이 들어왔어요</span>
        <span className="mt-1 block text-sm leading-6 text-muted">수사·재판 중이거나 미제인 사건과 제목이 비슷한 기사입니다. 원문을 확인해 주세요.</span>
      </span>
    </Link>
  );
}

/** 2026-11-22T16:52:00Z → '11월 23일 오전 1시 52분' (한국 시간) */
function kstTime(iso: string) {
  return new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/** 장부 한 줄: 왼쪽 일 이름, 오른쪽 명조 숫자. 처리할 것이 있으면 붉은 '대기' 도장 */
function Ledger({ href, label, value, hint, alert }: { href: string; label: string; value: number; hint?: string; alert?: boolean }) {
  const waiting = alert && value > 0;
  return (
    <li>
      <Link href={href} className="group flex items-center gap-4 px-1 py-3.5 transition-colors hover:bg-background/40 sm:px-2">
        <span className="min-w-0 flex-1">
          <span className="block font-medium group-hover:text-jade-ink">{label}</span>
          {hint && <span className="mt-0.5 block text-xs text-subtle">{hint}</span>}
        </span>
        {alert && <span className={`ad-stamp shrink-0 ${waiting ? "text-[var(--stamp)]" : "text-[var(--ok)] opacity-70"}`}>{waiting ? "대기" : "이상 없음"}</span>}
        <span className={`min-w-14 shrink-0 whitespace-nowrap text-right font-display text-3xl font-extrabold tabular-nums ${waiting ? "text-[var(--stamp)]" : ""}`}>{value.toLocaleString("ko-KR")}</span>
      </Link>
    </li>
  );
}

/** 작은 숫자 칸 (사건 파일 현황·방문자) */
function Tile({ href, label, value, hint }: { href: string; label: string; value: number; hint?: string }) {
  return (
    <Link href={href} className="block rounded-xl border border-line bg-background/40 p-4 transition-colors hover:border-jade-ink/50">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="mt-1.5 font-display text-3xl font-extrabold tabular-nums">{value.toLocaleString("ko-KR")}</p>
      {hint && <p className="mt-1 text-[11px] leading-4 text-subtle">{hint}</p>}
    </Link>
  );
}

async function OverviewCards() {
  let data: Overview;
  try { data = await adminGet<Overview>("/overview"); }
  catch (error) {
    if (error instanceof AdminApiError) return <ErrorBox message={error.message} />;
    throw error;
  }
  const waiting = data.cases.needsReview + data.moderation.held + data.moderation.reported + data.inquiries.open + data.inquiries.newFeedback;
  return (
    <div className="space-y-6">
      {data.cases.autoImported > 0 && (
        <Link href="/admin/cases?review=DRAFT" className="flex items-start gap-4 rounded-2xl border border-[var(--wait)]/40 bg-[var(--wait)]/10 p-4 transition-colors hover:border-[var(--wait)] sm:p-5">
          <span className="ad-stamp mt-0.5 shrink-0 text-[var(--wait)]">신규</span>
          <span className="min-w-0">
            <span className="block font-semibold">새로 들어온 사건 {data.cases.autoImported.toLocaleString("ko-KR")}건을 확인해 주세요</span>
            <span className="mt-1 block text-sm leading-6 text-muted">매일 새벽 자동으로 찾아 넣은 비공개 초안입니다. 내용과 출처를 확인하고, 고칠 곳은 고친 뒤 검증 완료·공개를 눌러 주세요.</span>
          </span>
        </Link>
      )}

      <Card>
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold">처리 대기 장부</h2>
            <p className="mt-1 text-sm text-muted">{waiting > 0 ? `오늘 처리할 일이 ${waiting.toLocaleString("ko-KR")}건 있어요.` : "지금은 밀린 일이 없어요."}</p>
          </div>
        </div>
        <ul className="mt-3 divide-y divide-dashed divide-line border-t border-line">
          <Ledger href="/admin/cases?review=NEEDS_REVIEW" label="검토 필요한 사건" value={data.cases.needsReview} alert />
          <Ledger href="/admin/inquiries?status=OPEN" label="답변 안 한 문의" value={data.inquiries.open} alert />
          <Ledger href="/admin/moderation?filter=reported" label="신고된 글" value={data.moderation.reported} alert />
          <Ledger href="/admin/moderation?filter=held" label="보류된 글" value={data.moderation.held} hint="AI 검사가 애매하거나 꺼져 있던 글" alert />
          <Ledger href="/admin/feedback?status=OPEN" label="새 의견" value={data.inquiries.newFeedback} alert />
          <Ledger href="/admin/news" label="확인 안 한 새 뉴스" value={data.briefing.newNews} hint="공개한 기사만 브리핑룸에 보입니다" />
          <Ledger href="/admin/moderation?filter=voters" label="참여 제한한 사람" value={data.moderation.blockedVoters} />
        </ul>
      </Card>

      <Card>
        <h2 className="font-display text-lg font-extrabold">기록 보관함</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Tile href="/admin/cases?published=true" label="공개 중인 사건" value={data.cases.published} />
          <Tile href="/admin/cases?review=DRAFT" label="사건 초안" value={data.cases.drafts} />
          <Tile href="/admin/cases?review=VERIFIED&published=false" label="검증 완료·비공개" value={data.cases.unpublishedVerified} />
          <Tile href="/admin/briefing?status=DRAFT" label="브리핑 초안" value={data.briefing.drafts} />
        </div>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4 text-sm font-semibold text-jade-ink">
          <Link href="/admin/growth">운영 목표·기록 <LinkArrow /></Link>
          <Link href="/admin/instagram/reels">릴스 성과 <LinkArrow /></Link>
          <Link href="/admin/youtube">유튜브 성과 <LinkArrow /></Link>
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-lg font-extrabold">근무 일지</h2>
        <p className="mt-1 text-xs text-subtle">사람이 손대지 않아도 정해진 때에 돌아가는 일입니다. 시각은 한국 시간입니다.</p>
        <ol className="mt-4 space-y-4 border-l border-line pl-5">
          {data.jobs.map((j) => (
            <li key={j.key} className="relative">
              <span className="ad-lamp absolute -left-[1.53rem] top-1.5" data-off={j.enabled ? undefined : ""} aria-hidden />
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-semibold">{j.name}</span>
                <span className={`text-xs ${j.enabled ? "text-jade-ink" : "text-subtle"}`}>{j.enabled ? j.schedule : "꺼져 있음"}</span>
              </p>
              <p className="mt-0.5 text-sm leading-6 text-muted">{j.description}</p>
              <p className="mt-0.5 text-xs text-subtle">마지막으로 한 때: {j.lastAt ? kstTime(j.lastAt) : j.key === "clouds" ? "보류된 글이 있을 때만 기록됩니다" : "아직 기록이 없습니다"}</p>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}

async function VisitorCards() {
  let analytics: Analytics;
  try { analytics = await adminGet<Analytics>("/analytics?days=7"); }
  catch (error) { if (error instanceof AdminApiError) return <ErrorBox message={error.message} />; throw error; }
  return (
    <Card>
      <h2 className="font-display text-lg font-extrabold">방문자 현황</h2>
      <p className="mt-1 text-xs text-muted">하루 단위 기기·접속 환경 기준의 추정치입니다.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Tile href="/admin/analytics?days=1" label="오늘 방문자" value={analytics.today.visitors} hint="명" />
        <Tile href="/admin/analytics?days=1" label="오늘 페이지 조회" value={analytics.today.views} hint="회" />
        <div className="col-span-2"><Tile href="/admin/analytics?days=7" label="최근 7일 페이지 조회" value={analytics.totals.views} hint="회 · 페이지를 연 횟수" /></div>
      </div>
    </Card>
  );
}

async function TodayReel() {
  let data: InstagramPosts;
  try { data = await adminGet<InstagramPosts>("/instagram/posts"); }
  catch (error) { if (error instanceof AdminApiError) return <ErrorBox message={`릴스 목표 상태를 불러오지 못했습니다: ${error.message}`} />; throw error; }
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const reels = data.items.filter(p => p.kind === "REEL" && p.postedOn.slice(0, 10) === today);
  const done = reels.length > 0;
  return (
    <section className="relative overflow-hidden rounded-2xl bg-[var(--paper)] p-5 text-[var(--paper-ink)] shadow-[0_14px_30px_-18px_rgb(30_20_10/0.6)] [background-image:linear-gradient(rgb(120_100_70/0.08)_1px,transparent_1px),linear-gradient(90deg,rgb(120_100_70/0.08)_1px,transparent_1px)] [background-size:22px_22px] sm:p-6">
      <span aria-hidden className="absolute -top-2 left-8 h-5 w-20 -rotate-3 rounded-[2px] bg-[#dccaa5]/90" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-[#7a6a52]">오늘의 릴스 · 매일 1개</p>
          <h2 className="mt-1.5 font-display text-xl font-extrabold leading-snug break-keep">{done ? "오늘 릴스를 올렸어요" : "오늘 릴스가 아직이에요"}</h2>
        </div>
        <span className={`ad-stamp shrink-0 ${done ? "text-[#3f8f84]" : "text-[#c4553f]"}`}>{done ? "완료" : "미완"}</span>
      </div>
      <p className="mt-2 text-sm leading-6 text-[#5d4f3c] break-keep">{done ? `${reels.length}개 기록 · ${reels[0].title}` : "자동 수집이 늦거나 기록이 빠질 수 있으니 게시 여부를 함께 확인해 주세요."}</p>
      <Link href="/admin/instagram/manage" className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--paper-ink)] px-4 text-sm font-bold text-[var(--paper)]">릴스 만들기 <LinkArrow /></Link>
    </section>
  );
}

type LoginAttempt = { createdAt: string; result: "success" | "wrong" | "blocked"; source: string; country: string | null; device: string | null; os: string | null };
const RESULT_LABEL = { success: "성공", wrong: "비밀번호 틀림", blocked: "시도 제한으로 막힘" } as const;
const ATTEMPT_DEVICE: Record<string, string> = { mobile: "휴대폰", tablet: "태블릿", pc: "PC" };
const ATTEMPT_OS: Record<string, string> = { ios: "iOS", android: "안드로이드", windows: "윈도우", mac: "맥", linux: "리눅스", chromeos: "크롬OS" };

async function LoginAttempts() {
  let data: { items: LoginAttempt[]; failed24h: number; failed30d: number };
  try {
    data = await adminGet<typeof data>("/login-attempts");
  } catch (e) {
    return <ErrorBox message={e instanceof AdminApiError ? e.message : "로그인 기록을 불러오지 못했습니다."} />;
  }
  const region = (code: string | null) => {
    if (!code) return "국가 확인 안 됨";
    try { return new Intl.DisplayNames(["ko"], { type: "region" }).of(code) ?? code; } catch { return code; }
  };
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold">관리실 로그인 시도</h2>
        <span className={`ad-stamp ${data.failed24h > 0 ? "text-[var(--stamp)]" : "text-[var(--ok)] opacity-70"}`}>{data.failed24h > 0 ? `24시간 실패 ${data.failed24h}` : "이상 없음"}</span>
      </div>
      <p className="mt-1 text-xs leading-5 text-muted">최근 30일 실패 {data.failed30d}건 · 같은 곳에서 15분에 5번 넘게 틀리면 자동으로 막힙니다. 표시는 IP 원문이 아닌 짧은 구분 기호입니다.</p>
      {data.items.length ? (
        <ul className="mt-3 max-h-72 divide-y divide-line overflow-y-auto text-sm">
          {data.items.slice(0, 30).map((a, i) => (
            <li key={i} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-2">
              <span className={a.result === "success" ? "" : "font-semibold text-[var(--stamp)]"}>{RESULT_LABEL[a.result]}</span>
              <span className="text-xs text-muted">{kstTime(a.createdAt)} · {region(a.country)}{a.device ? ` · ${ATTEMPT_DEVICE[a.device] ?? a.device}` : ""}{a.os ? ` ${ATTEMPT_OS[a.os] ?? a.os}` : ""} · <code>{a.source}</code></span>
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-sm text-muted">기록이 아직 없습니다. 이 기능 추가 이후 시도부터 남습니다.</p>}
    </Card>
  );
}
