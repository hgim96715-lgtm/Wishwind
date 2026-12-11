import Link from "next/link";
import { LinkArrow } from "@/components/common/LinkArrow";
import { Card, ErrorBox } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { NewsItem, Overview } from "@/lib/admin/types";

export async function FollowupAlert() {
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

export async function OverviewCards() {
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
          <Ledger href="/admin/news" label="확인 안 한 새 뉴스" value={data.briefing.newNews} hint="공개한 기사만 바람 브리핑에 보입니다" />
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

