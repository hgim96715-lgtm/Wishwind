import Link from "next/link";
import { LinkArrow } from "@/components/common/LinkArrow";
import { Suspense } from "react";
import { Card, ErrorBox, PageTitle, Skeleton } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { Analytics, InstagramPosts, Overview } from "@/lib/admin/types";
import type { CaseChangeWithCase } from "@/lib/cases/types";
import { API_URL } from "@/lib/cases/api";
import { MonthlyCalendar } from "@/components/admin/MonthlyCalendar";

export default function AdminHome() {
  return (
    <>
      <PageTitle title="오늘의 상황판" description="달력과 DB, 방문 현황을 한눈에 살펴봅니다." />
      <nav aria-label="상황판 메뉴" className="mb-6 flex flex-wrap gap-2 text-sm font-semibold">
        <Link href="/admin" aria-current="page" className="rounded-full bg-jade-deep px-4 py-2 text-white">오늘의 상황판</Link>
        <Link href="/admin/records" className="rounded-full border border-line px-4 py-2 hover:border-jade-ink">처리 대기·기록</Link>
      </nav>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Suspense fallback={<DashboardLoading label="운영 달력" />}><CalendarSection /></Suspense>
        <div className="space-y-6">
          <Suspense fallback={<DashboardLoading label="DB 현황" />}><DatabaseCard /></Suspense>
          <Suspense fallback={<DashboardLoading label="방문자 현황" />}><VisitorCards /></Suspense>
          <Suspense fallback={<DashboardLoading label="오늘의 릴스" />}><TodayReel /></Suspense>
          <Suspense fallback={<DashboardLoading label="관리실 로그인 시도" />}><LoginAttempts /></Suspense>
        </div>
      </div>
    </>
  );
}

async function CalendarSection() {
  const [changes, posts, youtube] = await Promise.allSettled([
    fetch(`${API_URL}/cases/changes`, { cache: "no-store" }).then(async response => {
      if (!response.ok) throw new Error("기념일 조회 실패");
      return (await response.json()) as { items: CaseChangeWithCase[] };
    }),
    adminGet<InstagramPosts>("/instagram/posts"),
    adminGet<{ snapshot: { videos: { snippet?: { title?: string; publishedAt?: string } }[] } | null }>("/youtube"),
  ]);
  const marks: { date: string; title: string; type: "기념일" | "릴스" | "인스타 피드" | "유튜브" }[] = [];
  if (changes.status === "fulfilled") for (const item of changes.value.items) {
    if (item.kind === "DAY" && item.observedOn) marks.push({ date: item.observedOn, title: item.name, type: "기념일" });
  }
  if (posts.status === "fulfilled") for (const item of posts.value.items) {
    if (item.kind === "REEL" || item.kind === "FEED") marks.push({ date: item.postedOn.slice(0, 10), title: item.title, type: item.kind === "REEL" ? "릴스" : "인스타 피드" });
  }
  if (youtube.status === "fulfilled") for (const video of youtube.value.snapshot?.videos ?? []) {
    const date = new Date(video.snippet?.publishedAt ?? "");
    if (Number.isFinite(date.getTime())) marks.push({ date: new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(date), title: video.snippet?.title ?? "유튜브 영상", type: "유튜브" });
  }
  const unavailable = [changes.status === "rejected" ? "기념일" : null, posts.status === "rejected" ? "인스타 기록" : null, youtube.status === "rejected" || !youtube.value.snapshot ? "유튜브 영상" : null].filter((value): value is string => value !== null);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return <MonthlyCalendar today={today} marks={marks} unavailable={unavailable} />;
}

async function DatabaseCard() {
  const [status, overview] = await Promise.allSettled([
    adminGet<{ connected: boolean }>("/overview/database-status"),
    adminGet<Overview>("/overview"),
  ]);
  const connected = status.status === "fulfilled" ? status.value.connected : null;
  return <Card>
    <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold text-jade-ink">기록 보관함</p><h2 className="mt-1 font-display text-xl font-extrabold">DB 현황</h2></div><span className={`ad-stamp ${connected === true ? "text-[var(--ok)]" : "text-[var(--stamp)]"}`}>{connected === true ? "연결됨" : connected === false ? "연결 실패" : "확인 불가"}</span></div>
    <p className="mt-2 text-xs leading-5 text-muted">{connected === true ? "지금 API 서버에서 DB에 접속했어요." : connected === false ? "API 서버가 DB에 접속하지 못했어요." : "API에서 DB 상태를 확인하지 못했어요."}</p>
    {overview.status === "fulfilled" ? <div className="mt-4 grid grid-cols-2 gap-3"><Tile href="/admin/cases?published=true" label="공개 중인 사건" value={overview.value.cases.published} hint="건" /><Tile href="/admin/cases?review=DRAFT" label="사건 초안" value={overview.value.cases.drafts} hint="건" /><Tile href="/admin/inquiries?status=OPEN" label="답변 안 한 문의" value={overview.value.inquiries.open} hint="건" /><Tile href="/admin/briefing?status=DRAFT" label="브리핑 초안" value={overview.value.briefing.drafts} hint="건" /></div> : <p className="mt-4 text-sm text-muted">기록 건수를 불러오지 못했습니다.</p>}
  </Card>;
}

function DashboardLoading({ label }: { label: string }) {
  return <div role="status" className="rounded-xl border border-line bg-surface p-4"><p className="mb-3 text-sm text-muted">{label} 불러오는 중입니다.</p><Skeleton /></div>;
}

/** 2026-11-22T16:52:00Z → '11월 23일 오전 1시 52분' (한국 시간) */
function kstTime(iso: string) {
  return new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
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
      <Link href="/admin/instagram/manage" className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--paper-ink)] px-4 text-sm font-bold text-[var(--paper)]">게시물 관리 <LinkArrow /></Link>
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
