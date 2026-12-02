import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AnalysisNav } from "@/components/admin/AnalysisNav";
import { ThisDevice } from "@/components/admin/ThisDevice";
import { AnalyticsTabs } from "@/components/admin/AnalyticsTabs";
import { Card, ErrorBox, FilterTabs, PageTitle, Skeleton } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { Analytics } from "@/lib/admin/types";

export const metadata: Metadata = { title: "참여 분석" };

export default function EngagementAnalyticsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <>
      <PageTitle
        title="참여 분석"
        description="사람들이 어떤 질문과 사건에 반응하는지 살펴보고, 홈과 브리핑에 이어 갈 주제를 찾습니다."
      />
      <AnalysisNav current="analytics" />
      <Suspense fallback={<div className="mb-4 min-h-20" aria-hidden />}><ThisDevice /></Suspense>
      <AnalyticsTabs current="engagement" />
      <Suspense fallback={<Skeleton />}>
        {searchParams.then((sp) => {
          const days = ["1", "7", "90"].includes(String(sp.days)) ? Number(sp.days) : 30;
          return (
            <>
              <FilterTabs
                current={String(days)}
                items={[1, 7, 30, 90].map((d) => ({ key: String(d), label: d === 1 ? "오늘" : `${d}일`, href: `/admin/analytics/engagement?days=${d}` }))}
              />
              <Suspense key={days} fallback={<Skeleton />}>
                <EngagementReport days={days} />
              </Suspense>
            </>
          );
        })}
      </Suspense>
    </>
  );
}

function Metric({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value.toLocaleString("ko-KR")}</p>
      <p className="mt-1 text-xs text-subtle">{hint}</p>
    </div>
  );
}

async function EngagementReport({ days }: { days: number }) {
  let analytics: Analytics;
  try {
    analytics = await adminGet<Analytics>(`/analytics?days=${days}`);
  } catch (error) {
    if (error instanceof AdminApiError) return <ErrorBox message={error.message} />;
    throw error;
  }

  const p = analytics.participation;
  const questions = analytics.topAnsweredQuestions;
  const maxAnswers = Math.max(1, ...questions.map((item) => item.answers));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Metric label="수사 노트 답변" value={p.answers} hint="사건 질문에 남긴 생각" />
        <Metric label="형량 의견" value={p.votes} hint="확정 형량에 대한 투표" />
        <Metric label="사용자 질문" value={p.questions} hint="사건에서 더 궁금한 점" />
        <Metric label="실종자들의 정원 응원" value={p.clouds} hint="실종자에게 보낸 마음" />
        <Metric label="함께 기억하기" value={p.remembers} hint="기간 내 남아 있는 기록" />
      </div>

      <Card>
        <h2 className="text-base font-semibold">형량 의견: 어떤 선택을 했을까?</h2>
        <p className="mt-2 text-sm leading-6 text-muted">선택한 기간에 처음 참여한 투표의 현재 선택입니다. 의견을 나중에 바꾸면 현재 선택으로 표시되며, 변경 이력은 저장하지 않습니다. 사건별로 의견이 갈리는지 살펴볼 수 있습니다.</p>
        {analytics.sentenceVotes === undefined ? <p className="mt-4 text-sm text-muted">상세 집계를 불러올 수 없습니다. API 배포 상태를 확인해 주세요.</p> : analytics.sentenceVotes.length === 0 ? <p className="mt-4 text-sm text-muted">선택한 기간에 기록된 형량 의견이 없습니다.</p> : <ul className="mt-4 divide-y divide-line rounded-lg border border-line">{analytics.sentenceVotes.map((v) => <li key={v.sentenceId} className="space-y-2 p-4"><Link className="font-semibold hover:underline" href={`/cases/${v.caseSlug}`}>{v.caseTitle}</Link><p className="text-xs text-muted">{v.penalty || "형량 정보 없음"} · {v.total}건</p><p className="text-sm">괜찮다 {v.agree} · 아니다 {v.disagree}</p><p className="text-xs text-muted">아니다 중: 너무 가볍다 {v.lenient} · 너무 무겁다 {v.harsh} · 이유 미선택 {v.unspecified}</p></li>)}</ul>}
        <p className="mt-3 text-xs text-subtle">최대 30개 형량 표시 · DB: SentenceVote (sentence_votes), choice와 direction</p>
      </Card>

      <Card>
        <h2 className="text-base font-semibold">함께 기억하기: 어떤 사건을 기억했을까?</h2>
        <p className="mt-2 text-sm leading-6 text-muted">선택한 기간에 남아 있는 기억 기록을 사건별로 모았습니다. 하루마다 바뀌는 방문자 기준이므로 실제 사람 수나 누적 클릭 횟수와 다를 수 있고, 취소한 기록은 포함되지 않습니다.</p>
        {analytics.rememberedCases === undefined ? <p className="mt-4 text-sm text-muted">상세 집계를 불러올 수 없습니다. API 배포 상태를 확인해 주세요.</p> : analytics.rememberedCases.length === 0 ? <p className="mt-4 text-sm text-muted">선택한 기간에 남아 있는 기억 기록이 없습니다.</p> : <ul className="mt-4 divide-y divide-line rounded-lg border border-line">{analytics.rememberedCases.map((item) => <li key={item.caseSlug} className="flex items-center justify-between gap-3 p-4"><Link className="min-w-0 break-words font-medium hover:underline" href={`/cases/${item.caseSlug}`}>{item.caseTitle ?? item.caseSlug}</Link><span className="shrink-0 text-sm tabular-nums">{item.total}건</span></li>)}</ul>}
        <p className="mt-3 text-xs text-subtle">최대 30개 사건 표시 · DB: CaseRemember (case_remembers), case_slug</p>
      </Card>

      <Card>
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">답변이 모인 질문</h2>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-subtle">
              공개된 수사 노트 답변을 질문별로 정렬했습니다. 지금은 분석만 하며, 상위 질문은 나중에 홈이나 브리핑 주제를 정할 때 참고할 수 있습니다.
            </p>
          </div>
          {questions.length > 0 && (
            <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand-fg">
              나중에 홈 검토 {Math.min(3, questions.length)}개
            </span>
          )}
        </div>

        {questions.length ? (
          <ol className="divide-y divide-line rounded-lg border border-line bg-background/40">
            {questions.map((item, index) => (
              <li key={item.questionId} className="grid gap-3 p-4 sm:grid-cols-[2rem_minmax(0,1fr)_7rem] sm:items-center">
                <span className="flex size-7 items-center justify-center rounded-full bg-line/60 text-xs font-semibold tabular-nums">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span className="truncate">{item.caseTitle}</span>
                    {index < 3 && <span className="rounded-full bg-jade-deep/10 px-2 py-0.5 text-jade-ink">검토 후보</span>}
                  </p>
                  <Link href={`/cases/${item.caseSlug}`} className="mt-1 block text-sm font-medium leading-6 hover:underline">
                    {item.question}
                  </Link>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line/60" aria-hidden>
                    <div className="h-full rounded-full bg-brand" style={{ width: `${(item.answers / maxAnswers) * 100}%` }} />
                  </div>
                </div>
                <p className="text-sm tabular-nums text-muted sm:text-right">
                  <strong className="text-lg text-foreground">{item.answers}</strong>건
                  {item.empathy > 0 && <span className="mt-1 block text-xs">공감 {item.empathy}개</span>}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="rounded-lg border border-dashed border-line px-4 py-10 text-center text-sm text-subtle">
            선택한 기간에 공개된 수사 노트 답변이 아직 없습니다.
          </p>
        )}
      </Card>

      <Card>
        <details>
          <summary className="cursor-pointer text-sm font-semibold">지표와 데이터베이스 확인 방법</summary>
          <p className="mt-3 text-sm leading-6 text-muted">위 숫자는 선택 기간에 생성되어 현재 남아 있는 기록입니다. 수사 노트·질문·응원 합계에는 보류나 숨김 글도 포함될 수 있으며, 질문별 목록은 공개 답변만 보여 줍니다.</p>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-muted">
            <li><strong className="text-foreground">수사 노트:</strong> UserAnswer / user_answers의 status, question_id, empathy_count. 공개 여부와 공감을 확인합니다.</li>
            <li><strong className="text-foreground">형량 의견:</strong> SentenceVote / sentence_votes의 sentence_id, choice, direction. 형량별 선택과 세부 이유를 확인합니다.</li>
            <li><strong className="text-foreground">사용자 질문:</strong> UserQuestion / user_questions의 case_id, status, curious_count. 사건과 공개 상태, 궁금해요 수를 확인합니다.</li>
            <li><strong className="text-foreground">정원 응원:</strong> CloudMessage / cloud_messages의 status, category. 공개 상태와 응원 분류를 확인합니다.</li>
            <li><strong className="text-foreground">함께 기억하기:</strong> CaseRemember / case_remembers의 case_slug, created_at. 어느 사건에 기록이 남았는지 확인합니다.</li>
          </ul>
          <p className="mt-3 text-xs text-subtle">모델 이름은 Prisma 기준이며, 슬래시 뒤는 실제 DB 테이블 이름입니다.</p>
        </details>
      </Card>

      <Card>
        <h2 className="text-sm font-semibold">홈에 활용하는 기준</h2>
        <div className="mt-4 grid gap-3 text-sm leading-6 sm:grid-cols-3">
          <p className="rounded-lg bg-background/60 p-3"><strong className="block">답변 수</strong><span className="text-muted">실제로 이야기가 많이 모인 질문인지 확인</span></p>
          <p className="rounded-lg bg-background/60 p-3"><strong className="block">공감 수</strong><span className="text-muted">방문자가 특히 공감한 관점이 있는지 확인</span></p>
          <p className="rounded-lg bg-background/60 p-3"><strong className="block">사건 조회수</strong><span className="text-muted">질문뿐 아니라 사건 자체의 관심도와 함께 판단</span></p>
        </div>
        <p className="mt-4 rounded-md bg-background/60 px-3 py-2 text-xs text-subtle">
          현재 홈 화면에는 아무것도 노출하지 않으며, 이 분석 결과가 홈을 자동으로 바꾸지도 않습니다.
        </p>
      </Card>
    </div>
  );
}
