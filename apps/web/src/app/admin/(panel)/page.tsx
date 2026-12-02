import Link from "next/link";
import { LinkArrow } from "@/components/common/LinkArrow";
import { Suspense } from "react";
import { Card, ErrorBox, PageTitle, Skeleton } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { Analytics, InstagramPosts, Overview, NewsItem } from "@/lib/admin/types";

export default function AdminHome() {
  return (
    <>
      <PageTitle title="한눈에 보기" description="방문자 현황과 오늘 확인할 일을 살펴봅니다." />
      <div className="space-y-6">
        <Suspense fallback={<Skeleton />}><VisitorCards /></Suspense>
        <Suspense fallback={<Skeleton />}><FollowupAlert /></Suspense>
        <Suspense fallback={<Skeleton />}><TodayReel /></Suspense>
        <Suspense fallback={<Skeleton />}><OverviewCards /></Suspense>
      </div>
    </>
  );
}

async function FollowupAlert() {
  const responses = await Promise.allSettled(["kr", "foreign"].map((scope) => adminGet<{ followups: NewsItem[] }>(`/news?status=NEW&scope=${scope}`)));
  const items = responses.flatMap((response) => response.status === "fulfilled" ? response.value.followups : []);
  if (responses.some((response) => response.status === "rejected")) return <p className="rounded-xl border border-line p-4 text-sm text-muted">후속 기사 알림을 모두 불러오지 못했습니다. 새 뉴스 확인에서 다시 확인해 주세요.</p>;
  return <Link href="/admin/news" className="block rounded-xl border border-jade/40 bg-jade/10 p-4 hover:border-jade"><p className="font-semibold">사건 후속 기사 검토 {items.length}건</p><p className="mt-1 text-sm text-muted">수사·재판 중 또는 미제 사건과 제목이 비슷한 기사입니다. 원문을 확인해 주세요.</p></Link>;
}

/** 2026-11-22T16:52:00Z → '11월 23일 오전 1시 52분' (한국 시간) */
function kstTime(iso: string) {
  return new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function Stat({ href, label, value, hint, alert }: { href: string; label: string; value: number; hint?: string; alert?: boolean }) {
  return (
    <Link
      href={href}
      className="block rounded-xl border border-line bg-surface p-5 shadow-sm transition-colors hover:border-jade-ink/60"
    >
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className={`mt-2 text-3xl font-bold tabular-nums sm:text-4xl ${alert && value > 0 ? "text-clay-ink" : ""}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-subtle">{hint}</p>}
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
  return (
    <div className="space-y-6">
      {data.cases.autoImported > 0 && (
        <Link
          href="/admin/cases?review=DRAFT"
          className="block rounded-xl border-2 border-[#b0832f]/50 bg-[#b0832f]/10 p-4 hover:border-[#b0832f]"
        >
          <p className="font-semibold">새로 들어온 사건 {data.cases.autoImported.toLocaleString("ko-KR")}건을 확인해 주세요</p>
          <p className="mt-1 text-sm text-muted">
            매일 새벽 자동으로 찾아 넣은 비공개 초안입니다. 내용과 출처를 확인하고, 고칠 곳은 고친 뒤 검증 완료·공개를 눌러 주세요.
          </p>
        </Link>
      )}
      <Card>
        <h2 className="mb-1 text-xl font-bold">확인할 일</h2><p className="mb-4 text-sm text-muted">숫자를 누르면 바로 처리할 수 있습니다.</p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Stat href="/admin/cases?review=NEEDS_REVIEW" label="검토 필요한 사건" value={data.cases.needsReview} alert />
          <Stat href="/admin/moderation?filter=held" label="보류된 글" value={data.moderation.held} hint="AI 검사가 애매하거나 꺼져 있던 글" alert />
          <Stat href="/admin/moderation?filter=reported" label="신고된 글" value={data.moderation.reported} alert />
          <Stat href="/admin/inquiries?status=OPEN" label="답변 안 한 문의" value={data.inquiries.open} alert />
          <Stat href="/admin/feedback?status=OPEN" label="새 의견" value={data.inquiries.newFeedback} alert />
          <Stat href="/admin/moderation?filter=voters" label="참여 제한한 사람" value={data.moderation.blockedVoters} />
          <Stat href="/admin/news" label="확인 안 한 새 뉴스" value={data.briefing.newNews} hint="공개한 기사만 브리핑룸에 보입니다" />
        </div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold">사건 파일</h2>
          <div className="grid grid-cols-2 gap-3">
            <Stat href="/admin/cases?published=true" label="공개 중" value={data.cases.published} />
            <Stat href="/admin/cases?review=DRAFT" label="초안" value={data.cases.drafts} />
            <Stat href="/admin/cases?review=VERIFIED&published=false" label="검증 완료, 아직 비공개" value={data.cases.unpublishedVerified} />
            <Stat href="/admin/briefing?status=DRAFT" label="브리핑 초안" value={data.briefing.drafts} />
          </div>
        </Card>
        <Card>
          <h2 className="mb-2 text-sm font-semibold">채널 운영</h2>
          <p className="text-sm leading-6 text-muted">인스타그램과 유튜브 성과를 살펴보고 목표와 실험을 정리합니다.</p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold text-jade-ink">
            <Link href="/admin/growth">운영 목표·기록 <LinkArrow /></Link>
            <Link href="/admin/instagram/reels">릴스 성과 <LinkArrow /></Link>
            <Link href="/admin/youtube">유튜브 성과 <LinkArrow /></Link>
          </div>
        </Card>
      </div>
      <details className="rounded-lg border border-line bg-surface p-5">
        <summary className="cursor-pointer text-sm font-semibold">자동 작업 상태</summary>
        <p className="mb-3 text-xs text-subtle">사람이 손대지 않아도 정해진 때에 돌아가는 일입니다. 시각은 한국 시간입니다.</p>
        <ul className="divide-y divide-line text-sm">
          {data.jobs.map((j) => (
            <li key={j.key} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:gap-4">
              <div className="w-40 shrink-0">
                <p className="font-medium">{j.name}</p>
                <p className="text-xs text-jade-ink">{j.enabled ? j.schedule : "꺼져 있음"}</p>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-muted">{j.description}</p>
                <p className="mt-1 text-xs text-subtle">마지막으로 한 때: {j.lastAt ? kstTime(j.lastAt) : j.key === "clouds" ? "보류된 글이 있을 때만 기록됩니다" : "아직 기록이 없습니다"}</p>
              </div>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

async function VisitorCards() {
  let analytics: Analytics;
  try { analytics = await adminGet<Analytics>("/analytics?days=7"); }
  catch (error) { if (error instanceof AdminApiError) return <ErrorBox message={error.message} />; throw error; }
  return <section>
    <h2 className="mb-1 text-xl font-bold">방문자 현황</h2>
    <p className="mb-3 text-xs text-muted">방문자는 하루 단위 기기·접속 환경 기준의 추정치입니다.</p>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Stat href="/admin/analytics?days=1" label="오늘 방문자" value={analytics.today.visitors} hint="명 · 하루 단위 추정" />
      <Stat href="/admin/analytics?days=1" label="오늘 페이지 조회" value={analytics.today.views} hint="회 · 페이지를 연 횟수" />
      <Stat href="/admin/analytics?days=7" label="최근 7일 페이지 조회" value={analytics.totals.views} hint="회 · 페이지를 연 횟수" />
    </div>
  </section>;
}

async function TodayReel() {
  let data: InstagramPosts;
  try { data = await adminGet<InstagramPosts>("/instagram/posts"); }
  catch (error) { if (error instanceof AdminApiError) return <ErrorBox message={`릴스 목표 상태를 불러오지 못했습니다: ${error.message}`} />; throw error; }
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const reels = data.items.filter(p => p.kind === "REEL" && p.postedOn.slice(0, 10) === today);
  return <section className="rounded-xl border border-jade-ink/40 bg-jade/10 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
    <div><p className="text-xs font-bold tracking-wide text-jade-ink">매일 릴스 1개 · 한국 시간 {today}</p><h2 className="mt-2 text-xl font-bold sm:text-2xl">{reels.length ? "오늘 릴스 기록이 있습니다" : "오늘 릴스 기록이 아직 없습니다"}</h2><p className="mt-2 text-sm leading-6 text-muted">{reels.length ? `오늘 기록된 릴스 ${reels.length}개 · ${reels[0].title}` : "목표는 매일 1개입니다. 자동 수집 지연이나 미기록이 있을 수 있으니 게시 여부를 함께 확인합니다."}</p></div>
    <Link href="/admin/instagram/manage" className="mt-4 inline-flex shrink-0 rounded-lg bg-jade-deep px-4 py-3 text-sm font-bold text-white sm:mt-0">릴스 만들기 <span className="ml-2"><LinkArrow /></span></Link>
  </section>;
}
