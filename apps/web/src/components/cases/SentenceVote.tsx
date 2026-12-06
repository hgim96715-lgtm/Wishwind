"use client";

import { useEffect, useState } from "react";
import { LuThumbsDown, LuThumbsUp } from "react-icons/lu";
import type {
  SentenceVoteChoice,
  SentenceVoteDirection,
  SentenceVoteState,
} from "@/lib/cases/types";
import { useLocale } from "@/i18n/client";

const TEXT = {
  ko: {
    AGREE: "괜찮다", DISAGREE: "아니다", TOO_LENIENT: "너무 가볍습니다", TOO_HARSH: "너무 무겁습니다",
    compactQ: "이 형량, 적절한가요?", fullQ: "이 형량이 괜찮다고 생각하십니까?", whichWay: "어느 쪽이라고 생각하십니까?",
    failed: "투표를 처리하지 못했습니다.", failedRetry: "투표를 처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
    voters: (n: string) => `${n}명 참여`, canChange: " · 다른 쪽을 누르면 의견을 바꿀 수 있습니다",
    directionNote: (d: string, t: string) => `아니다 ${d}명 중 ${t}명이 고른 결과입니다`,
  },
  en: {
    AGREE: "Fair", DISAGREE: "Not fair", TOO_LENIENT: "Too lenient", TOO_HARSH: "Too harsh",
    compactQ: "Is this sentence fair?", fullQ: "Do you think this sentence is fair?", whichWay: "Which way?",
    failed: "Couldn't record your vote.", failedRetry: "Couldn't record your vote. Please try again in a moment.",
    voters: (n: string) => `${n} votes`, canChange: " · Tap the other option to change your vote",
    directionNote: (d: string, t: string) => `Chosen by ${t} of the ${d} who voted "not fair"`,
  },
};

const OPTIONS = [
  {
    choice: "AGREE",
    Icon: LuThumbsUp,
    selected: "border-jade bg-jade text-white",
    idle: "hover:border-jade/60 hover:text-jade-ink-soft",
  },
  {
    choice: "DISAGREE",
    Icon: LuThumbsDown,
    selected: "border-brand bg-brand text-white",
    idle: "hover:border-brand/60 hover:text-brand-fg",
  },
] as const;

const DIRECTIONS = [
  { direction: "TOO_LENIENT" },
  { direction: "TOO_HARSH" },
] as const;

/** 형량 찬반 투표. 쿠키에 묶인 내 투표와 집계는 요청 시점 데이터라 브라우저에서 불러옴 */
export function SentenceVote({ sentenceId, compact }: { sentenceId: string; compact?: boolean }) {
  const en = useLocale() === "en";
  const tx = TEXT[en ? "en" : "ko"];
  const num = (n: number) => n.toLocaleString(en ? "en-US" : "ko-KR");
  const [vote, setVote] = useState<SentenceVoteState | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const endpoint = `/api/sentences/${encodeURIComponent(sentenceId)}/vote`;

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal, cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`투표 조회 실패 ${res.status}`);
        return res.json() as Promise<SentenceVoteState>;
      })
      .then((state) => {
        setVote(state);
        setFailed(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [endpoint]);

  const cast = async (choice: SentenceVoteChoice, direction?: SentenceVoteDirection) => {
    setPending(true);
    setFailed(false);
    try {
      const res = await fetch(endpoint, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ choice, direction }),
      });
      if (!res.ok) throw new Error(`투표 실패 ${res.status}`);
      setVote((await res.json()) as SentenceVoteState);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  };

  const results = vote?.results;
  const agreePercent = results?.total
    ? Math.round((results.agree / results.total) * 100)
    : 0;
  const directionTotal = results ? results.tooLenient + results.tooHarsh : 0;
  const lenientPercent = directionTotal
    ? Math.round((results!.tooLenient / directionTotal) * 100)
    : 0;

  if (compact) {
    return (
      <div className="mt-4 border-t border-line pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold">{tx.compactQ}</p>
          <div className="flex gap-2">
            {OPTIONS.map(({ choice, Icon, selected, idle }) => {
              const label = tx[choice];
              const isMine = vote?.choice === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  aria-pressed={isMine}
                  disabled={pending || !vote}
                  onClick={() => cast(choice)}
                  className={`flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/25 disabled:cursor-wait ${
                    isMine ? selected + " border-transparent" : `border-line bg-background text-muted ${idle}`
                  }`}
                >
                  <Icon aria-hidden className="size-3.5" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        {vote?.choice === "DISAGREE" && (
          <div className="mt-3 flex flex-wrap gap-2">
            {DIRECTIONS.map(({ direction }) => {
              const label = tx[direction];
              const isMine = vote.direction === direction;
              return (
                <button
                  key={direction}
                  type="button"
                  aria-pressed={isMine}
                  disabled={pending}
                  onClick={() => cast("DISAGREE", direction)}
                  className={`h-7 rounded-full border px-3 text-xs font-semibold transition-colors outline-none disabled:cursor-wait ${
                    isMine
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-background text-muted hover:border-brand/60 hover:text-brand-fg"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
        <div aria-live="polite" className="mt-3 text-xs">
          {failed && <p role="alert" className="text-brand-fg">{tx.failed}</p>}
          {results && !failed && (
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-jade-ink-soft">{tx.AGREE} {agreePercent}%</span>
                <span className="text-brand-fg">{tx.DISAGREE} {100 - agreePercent}%</span>
              </div>
              <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-brand">
                <div className="h-full bg-jade transition-[width] duration-300" style={{ width: `${agreePercent}%` }} />
              </div>
              <p className="mt-1 text-center text-subtle">{tx.voters(num(results.total))}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 border-t border-line pt-5">
      <p className="text-center font-semibold">{tx.fullQ}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {OPTIONS.map(({ choice, Icon, selected, idle }) => {
              const label = tx[choice];
          const isMine = vote?.choice === choice;
          return (
            <button
              key={choice}
              type="button"
              aria-pressed={isMine}
              disabled={pending || !vote}
              onClick={() => cast(choice)}
              className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-xl border-2 text-sm font-semibold transition-colors outline-none focus-visible:ring-4 focus-visible:ring-brand/25 disabled:cursor-wait ${
                isMine ? selected : `border-line bg-background text-muted ${idle}`
              }`}
            >
              <Icon aria-hidden className="size-7" />
              {label}
            </button>
          );
        })}
      </div>

      {vote?.choice === "DISAGREE" && (
        <div className="mt-4 rounded-xl bg-brand/8 p-4">
          <p className="text-center text-sm font-semibold">{tx.whichWay}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DIRECTIONS.map(({ direction }) => {
              const label = tx[direction];
              const isMine = vote.direction === direction;
              return (
                <button
                  key={direction}
                  type="button"
                  aria-pressed={isMine}
                  disabled={pending}
                  onClick={() => cast("DISAGREE", direction)}
                  className={`min-h-11 rounded-lg border px-2 text-sm font-semibold transition-colors outline-none focus-visible:ring-4 focus-visible:ring-brand/25 disabled:cursor-wait ${
                    isMine
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-background text-muted hover:border-brand/60 hover:text-brand-fg"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div aria-live="polite" className="mt-4 text-sm">
        {failed && (
          <p role="alert" className="text-center text-brand-fg">
            {tx.failedRetry}
          </p>
        )}
        {results && !failed && (
          <div>
            <div className="flex justify-between font-semibold">
              <span className="text-jade-ink-soft">{tx.AGREE} {agreePercent}%</span>
              <span className="text-brand-fg">{tx.DISAGREE} {100 - agreePercent}%</span>
            </div>
            <div aria-hidden className="mt-2 h-2.5 overflow-hidden rounded-full bg-brand">
              <div
                className="h-full bg-jade transition-[width] duration-300"
                style={{ width: `${agreePercent}%` }}
              />
            </div>
            <p className="mt-2 text-center text-xs text-subtle">
              {tx.voters(num(results.total))}{tx.canChange}
            </p>
            {directionTotal > 0 && (
              <div className="mt-4 border-t border-line pt-3">
                <div className="flex justify-between text-xs font-semibold text-muted">
                  <span>{tx.TOO_LENIENT} {lenientPercent}%</span>
                  <span>{tx.TOO_HARSH} {100 - lenientPercent}%</span>
                </div>
                <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-brand/30">
                  <div
                    className="h-full bg-brand transition-[width] duration-300"
                    style={{ width: `${lenientPercent}%` }}
                  />
                </div>
                <p className="mt-1.5 text-center text-xs text-subtle">
                  {tx.directionNote(num(results.disagree), num(directionTotal))}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
