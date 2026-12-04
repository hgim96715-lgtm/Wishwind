"use client";

import Link from "next/link";
import { useState } from "react";
import { FaInstagram } from "react-icons/fa";
import { LuArrowRight, LuCheck, LuLink, LuUsers } from "react-icons/lu";
import { CATEGORY_LABEL, COUNTRY_LABEL, caseRoomCountry } from "@/lib/cases/labels";
import { INSTAGRAM_URL } from "@/lib/site";
import { percent, weekRangeLabel, type WeeklyPick, type WeeklyResponse } from "@/lib/weekly/types";

const fmt = (n: number) => n.toLocaleString("ko-KR");

/**
 * 고르기 전: 보기 버튼 + 참여 인원만 (남의 선택에 휩쓸리지 않게 비율은 숨김)
 * 고른 뒤: 보기별 비율 막대 + 사건 파일로 이어지는 길 + 금요일 결과 공개 안내
 */
export function WeeklyCaseFileCard({ initial }: { initial: WeeklyPick }) {
  const [pick, setPick] = useState(initial);
  const [pending, setPending] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const voted = pick.myChoice !== null && pick.votes !== null;
  const solved = pick.case.status === "SOLVED";
  const caseHref = `/cases/${encodeURIComponent(pick.case.slug)}`;
  const leader = voted ? pick.votes!.indexOf(Math.max(...pick.votes!)) : -1;

  const choose = async (choice: number) => {
    if (voted || pending !== null) return;
    setPending(choice);
    setError(null);
    try {
      const res = await fetch(`/api/weekly/${pick.id}/vote`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ choice }),
      });
      const body = (await res.json()) as WeeklyResponse & { message?: string };
      if (!res.ok || !body.pick) throw new Error(typeof body.message === "string" ? body.message : "저장하지 못했습니다.");
      setPick(body.pick);
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
    } finally {
      setPending(null);
    }
  };

  const copyLink = async () => {
    try {
      const url = `${window.location.origin}/?utm_source=weekly`;
      await navigator.clipboard.writeText(`이번 주의 사건 파일: ${pick.case.title}\nQ. ${pick.question}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setError("링크를 복사하지 못했습니다.");
    }
  };

  return (
    <section aria-labelledby="weekly-title" className="relative mb-7 md:mb-9">
      {/* 서류철 탭 */}
      <div className="relative z-10 ml-4 inline-flex items-center gap-2 rounded-t-lg border border-b-0 border-brand/30 bg-clay-wash px-3 py-1.5">
        <span aria-hidden className="size-1.5 rounded-full bg-brand" />
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-brand-fg">Weekly Case File</p>
      </div>

      <div className="relative -mt-px overflow-hidden rounded-2xl border border-brand/30 bg-surface shadow-[0_1px_0_rgb(0_0_0/0.03),0_12px_32px_-18px_rgb(120_60_30/0.35)]">
        <span aria-hidden className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-brand/[0.07]" />

        <div className="relative grid gap-6 p-5 sm:p-7 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-8">
          {/* 왼쪽: 사건 */}
          <div className="flex min-w-0 flex-col">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-subtle">
              <span className="font-semibold text-brand-fg">이번 주의 사건 파일</span>
              <span aria-hidden>·</span>
              <span>{weekRangeLabel(pick.weekStart, pick.weekEnd)}</span>
            </div>
            <h2 id="weekly-title" className="mt-2 text-2xl font-bold leading-tight tracking-tight">
              <Link href={caseHref} className="decoration-brand/40 underline-offset-4 hover:underline">
                {pick.case.title}
              </Link>
            </h2>
            <p className="mt-1 text-xs text-subtle">
              {COUNTRY_LABEL[caseRoomCountry(pick.case.country)]} · {CATEGORY_LABEL[pick.case.category]}
              {pick.case.occurredAt && ` · ${pick.case.occurredAt.slice(0, 4)}`} · {solved ? "해결된 사건" : "아직 풀리지 않은 사건"}
            </p>
            <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted">{pick.case.summary}</p>
            {pick.note && (
              <p className="mt-3 border-l-2 border-brand/50 pl-3 text-sm leading-6 text-foreground">{pick.note}</p>
            )}
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
              <Link
                href={caseHref}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-background px-4 text-sm font-semibold transition-colors hover:border-foreground/40"
              >
                사건 파일 열기
                <LuArrowRight aria-hidden className="size-4" />
              </Link>
              <button
                type="button"
                onClick={() => void copyLink()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm text-muted transition-colors hover:text-foreground"
              >
                {copied ? <LuCheck aria-hidden className="size-4" /> : <LuLink aria-hidden className="size-4" />}
                {copied ? "복사했습니다" : "친구에게 묻기"}
              </button>
            </div>
          </div>

          {/* 오른쪽: 질문 하나 */}
          <div className="min-w-0 rounded-xl border border-dashed border-brand/35 bg-brand/[0.04] p-4 sm:p-5">
            <p className="font-semibold leading-7">
              <span className="mr-1.5 font-mono text-brand-fg">Q.</span>
              {pick.question}
            </p>

            <ul className="mt-4 space-y-2" aria-live="polite">
              {pick.choices.map((choice, i) => {
                if (!voted) {
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        onClick={() => void choose(i)}
                        disabled={pending !== null}
                        className="group flex min-h-12 w-full items-center gap-3 rounded-lg border border-line bg-surface px-3.5 py-2.5 text-left text-sm transition-all hover:-translate-y-px hover:border-brand/60 hover:shadow-sm disabled:translate-y-0 disabled:opacity-60"
                      >
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-line font-mono text-[11px] text-subtle transition-colors group-hover:border-brand group-hover:text-brand-fg">
                          {String.fromCharCode(65 + i)}
                        </span>
                        <span className="min-w-0 flex-1">{pending === i ? "남기는 중…" : choice}</span>
                      </button>
                    </li>
                  );
                }
                const n = pick.votes![i] ?? 0;
                const p = percent(n, pick.total);
                const mine = pick.myChoice === i;
                return (
                  <li key={i} className={`relative overflow-hidden rounded-lg border px-3.5 py-2.5 text-sm ${mine ? "border-brand/60" : "border-line"}`}>
                    <span
                      aria-hidden
                      className={`absolute inset-y-0 left-0 origin-left rounded-l-lg transition-[width] duration-700 ease-out ${mine ? "bg-brand/20" : i === leader ? "bg-jade/15" : "bg-line/50"}`}
                      style={{ width: `${p}%` }}
                    />
                    <span className="relative flex items-center gap-3">
                      <span className="min-w-0 flex-1">
                        {choice}
                        {mine && <span className="ml-1.5 rounded bg-brand/15 px-1.5 py-px text-[11px] font-semibold text-brand-fg">내 선택</span>}
                      </span>
                      <span className="shrink-0 font-mono text-sm font-bold tabular-nums">{p}%</span>
                    </span>
                  </li>
                );
              })}
            </ul>

            {error && <p role="alert" className="mt-3 text-sm text-clay-ink">{error}</p>}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-subtle">
              <span className="inline-flex items-center gap-1.5">
                <LuUsers aria-hidden className="size-3.5" />
                {pick.total > 0 ? <>지금까지 <strong className="font-semibold text-foreground">{fmt(pick.total)}명</strong> 참여</> : "첫 번째로 생각을 남겨 주세요"}
              </span>
              {!voted && <span>고르면 다른 사람들의 선택이 보입니다</span>}
            </div>

            {voted && (
              <div className="mt-4 space-y-2 border-t border-brand/20 pt-4">
                <Link
                  href={`${caseHref}#questions`}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-brand px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                >
                  왜 그렇게 생각하는지 수사 노트로 남기기
                  <LuArrowRight aria-hidden className="size-4" />
                </Link>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex items-center justify-center gap-1.5 text-xs text-muted transition-colors hover:text-foreground"
                >
                  <FaInstagram aria-hidden className="size-3.5" />
                  금요일에 인스타그램에서 결과를 함께 봅니다
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
