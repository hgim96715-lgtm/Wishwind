import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm, Button } from "@/components/admin/ActionForm";
import { CopyText } from "@/components/admin/CopyText";
import { Card, ErrorBox, Field, PageTitle, Skeleton, inputClass } from "@/components/admin/ui";
import { removeWeeklyPick, saveWeeklyPick } from "@/app/admin/actions";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import { percent, weekRangeLabel, type AdminWeeklyPick, type AdminWeeklyResponse } from "@/lib/weekly/types";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "이번 주의 사건 파일" };

const DAY_MS = 86_400_000;

/** 한국 시간 기준 이번 주·다음 주 월요일 (YYYY-MM-DD) */
function kstMondays() {
  const now = new Date(Date.now() + 9 * 3_600_000);
  const day = now.getUTCDay() || 7;
  const thisMonday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (day - 1)));
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { thisWeek: iso(thisMonday), nextWeek: iso(new Date(thisMonday.getTime() + 7 * DAY_MS)) };
}

export default function WeeklyAdminPage() {
  return (
    <>
      <PageTitle
        title="이번 주의 사건 파일"
        description="한 주에 사건 하나, 질문 하나. 홈 최상단에 보이고, 금요일에 결과를 릴스·스토리로 공개합니다."
      />
      <Card className="mb-6 border-jade-ink/30 bg-jade/5">
        <p className="text-xs font-bold text-jade-ink">주간 루틴</p>
        <ol className="mt-2 grid gap-2 text-sm leading-6 text-muted sm:grid-cols-3">
          <li><strong className="text-foreground">월</strong> · 사건과 질문을 정하고 &lsquo;스토리 이미지 (질문)&rsquo;으로 소개 (링크: 사이트 홈)</li>
          <li><strong className="text-foreground">수</strong> · 참여 수를 보고 스토리로 한 번 더 알리기</li>
          <li><strong className="text-foreground">금</strong> · &lsquo;스토리 이미지 (결과)&rsquo;와 결과 문구로 결과 공개 + 다음 주 사건 예고</li>
        </ol>
        <p className="mt-3 text-xs leading-5 text-subtle">
          보기는 &lsquo;무엇이 필요한가&rsquo;를 고르게 만들고, 특정인을 범인으로 지목하거나 피해자를 탓하는 보기는 만들지 않습니다.
        </p>
      </Card>
      <Suspense fallback={<Skeleton />}>
        <WeeklyBody />
      </Suspense>
    </>
  );
}

async function WeeklyBody() {
  let data: AdminWeeklyResponse;
  try {
    data = await adminGet<AdminWeeklyResponse>("/weekly");
  } catch (e) {
    if (e instanceof AdminApiError) return <ErrorBox message={e.message} />;
    throw e;
  }
  const { thisWeek, nextWeek } = kstMondays();
  const current = data.picks.find((p) => p.weekStart === thisWeek);
  const upcoming = data.picks.find((p) => p.weekStart === nextWeek);
  const editing = current ? upcoming : undefined;

  return (
    <div className="space-y-8">
      <section className="grid gap-4 lg:grid-cols-2">
        <PickForm
          title={current ? "다음 주 사건 정하기" : "이번 주 사건 정하기"}
          weekStart={current ? nextWeek : thisWeek}
          initial={current ? editing : undefined}
          cases={data.cases}
        />
        {current ? (
          <Card>
            <p className="text-xs font-bold text-brand-fg">지금 홈에 보이는 중 · {weekRangeLabel(current.weekStart, current.weekEnd)}</p>
            <PickResult pick={current} />
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-medium">이번 주 내용 고치기</summary>
              <div className="mt-3">
                <PickForm title="" weekStart={current.weekStart} initial={current} cases={data.cases} bare />
              </div>
            </details>
          </Card>
        ) : (
          <Card className="border-dashed">
            <p className="text-sm leading-6 text-muted">
              이번 주 사건이 아직 없어 홈에 &lsquo;이번 주의 사건 파일&rsquo;이 보이지 않습니다. 왼쪽에서 정하면 바로 홈 최상단에 나타납니다.
            </p>
          </Card>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold">지난 주 결과</h2>
        {data.picks.filter((p) => p.weekStart < thisWeek).length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-line p-6 text-sm text-muted">아직 지난 기록이 없습니다.</p>
        ) : (
          <ul className="mt-3 grid gap-4 lg:grid-cols-2">
            {data.picks
              .filter((p) => p.weekStart < thisWeek)
              .map((p) => (
                <li key={p.id}>
                  <Card>
                    <p className="text-xs text-subtle">{weekRangeLabel(p.weekStart, p.weekEnd)}</p>
                    <PickResult pick={p} />
                  </Card>
                </li>
              ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function resultText(p: AdminWeeklyPick) {
  const lines = p.choices.map((c, i) => `${String.fromCharCode(65 + i)}. ${c} — ${percent(p.votes[i] ?? 0, p.total)}%`);
  return [
    `[이번 주의 사건 파일] ${p.case.title}`,
    `Q. ${p.question}`,
    "",
    ...lines,
    "",
    `${p.total.toLocaleString("ko-KR")}명이 함께 생각을 남겨 주셨습니다.`,
    `사건 파일 보기 → ${SITE_URL}/cases/${p.case.slug}?s=ig`,
  ].join("\n");
}

function PickResult({ pick }: { pick: AdminWeeklyPick }) {
  return (
    <div className="mt-2">
      <p className="font-semibold">{pick.case.title}</p>
      <p className="mt-1 text-sm text-muted">Q. {pick.question}</p>
      <ul className="mt-3 space-y-1.5">
        {pick.choices.map((c, i) => {
          const p = percent(pick.votes[i] ?? 0, pick.total);
          return (
            <li key={i} className="relative overflow-hidden rounded-md border border-line px-3 py-1.5 text-sm">
              <span aria-hidden className="absolute inset-y-0 left-0 bg-jade/15" style={{ width: `${p}%` }} />
              <span className="relative flex justify-between gap-3">
                <span>{c}</span>
                <span className="font-mono tabular-nums">{p}% · {pick.votes[i] ?? 0}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-subtle">참여 {pick.total.toLocaleString("ko-KR")}명</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={`/admin/weekly-story?week=${pick.weekStart}`} download className="ad-chip">스토리 이미지 (질문)</a>
        <a href={`/admin/weekly-story?week=${pick.weekStart}&mode=result`} download className="ad-chip">스토리 이미지 (결과)</a>
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-muted">결과 문구 복사 (릴스·스토리용)</summary>
        <CopyText text={resultText(pick)} />
      </details>
      <ActionForm action={removeWeeklyPick.bind(null, pick.weekStart)} confirmMessage={`${weekRangeLabel(pick.weekStart, pick.weekEnd)} 기록을 지울까요? 참여 기록도 함께 지워집니다.`} className="mt-3">
        <Button tone="danger">이 주 기록 지우기</Button>
      </ActionForm>
    </div>
  );
}

function PickForm({
  title,
  weekStart,
  initial,
  cases,
  bare = false,
}: {
  title: string;
  weekStart: string;
  initial?: AdminWeeklyPick;
  cases: AdminWeeklyResponse["cases"];
  bare?: boolean;
}) {
  const listId = `weekly-cases-${weekStart}`;
  const form = (
    <ActionForm action={saveWeeklyPick}>
      {title && <h2 className="text-base font-semibold">{title}</h2>}
      <Field label="주 시작일 (월요일)">
        <input type="date" name="weekStart" defaultValue={weekStart} required className={inputClass} />
      </Field>
      <Field label="사건 주소" hint="사건 제목을 입력하면 목록에서 고를 수 있습니다. 공개된 사건만 됩니다.">
        <input name="caseSlug" list={listId} defaultValue={initial?.case.slug} required pattern="[a-z0-9\-]+" placeholder="예: hwaseong-serial-murders" className={inputClass} />
        <datalist id={listId}>
          {cases.map((c) => (
            <option key={c.slug} value={c.slug} label={c.title} />
          ))}
        </datalist>
      </Field>
      <Field label="질문" hint="해결된 사건: 같은 일이 반복되지 않으려면? / 미제 사건: 무엇이 풀리면 실마리가 될까?">
        <input name="question" defaultValue={initial?.question} required minLength={5} maxLength={200} className={inputClass} />
      </Field>
      <fieldset className="space-y-2">
        <legend className="mb-1 text-xs font-medium text-muted">보기 (2~4개)</legend>
        {[0, 1, 2, 3].map((i) => (
          <input
            key={i}
            name={`choice${i}`}
            defaultValue={initial?.choices[i]}
            required={i < 2}
            maxLength={80}
            placeholder={`보기 ${String.fromCharCode(65 + i)}${i < 2 ? "" : " (선택)"}`}
            className={inputClass}
          />
        ))}
      </fieldset>
      <Field label="한 줄 덧붙이기 (선택)" hint="예: 이 사건 뒤에 ○○법이 만들어졌습니다.">
        <input name="note" defaultValue={initial?.note ?? ""} maxLength={300} className={inputClass} />
      </Field>
      <Button tone="primary">저장</Button>
    </ActionForm>
  );
  return bare ? form : <Card>{form}</Card>;
}
