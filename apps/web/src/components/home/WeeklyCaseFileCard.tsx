"use client";

import Link from "@/i18n/Link";
import { useEffect, useState } from "react";
import { FaInstagram } from "react-icons/fa";
import { LuArrowRight, LuCheck, LuShare2, LuUndo2, LuUsers } from "react-icons/lu";
import { caseLabels, caseRoomCountry } from "@/lib/cases/labels";
import { useLocale } from "@/i18n/client";
import { INSTAGRAM_URL } from "@/lib/site";
import { copyText } from "@/lib/share/copy";
import { percent, weekRangeLabel, type WeeklyPick, type WeeklyResponse } from "@/lib/weekly/types";
import "./weekly.css";


/**
 * 고르기 전: 보기 버튼 + 참여 인원만 (남의 선택에 휩쓸리지 않게 비율은 숨김)
 * 고른 뒤: 보기별 비율 막대 + 사건 파일로 이어지는 길 + 금요일 결과 공개 안내
 */
export function WeeklyCaseFileCard({ initial }: { initial: WeeklyPick }) {
  const lang = useLocale();
  const en = lang === "en";
  const L = caseLabels(lang);
  const fmt = (n: number) => n.toLocaleString(en ? "en-US" : "ko-KR");
  const [pick, setPick] = useState(initial);
  const [pending, setPending] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/weekly/current", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<WeeklyResponse>) : null))
      .then((body) => {
        if (alive && body?.pick?.id === initial.id) setPick(body.pick);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [initial.id]);

  const voted = pick.myChoice !== null && pick.votes !== null;
  const solved = pick.case.status === "SOLVED";
  const caseHref = `/cases/${encodeURIComponent(pick.case.slug)}`;
  const leader = voted ? pick.votes!.indexOf(Math.max(...pick.votes!)) : -1;

  const send = async (choice: number | null) => {
    if (pending !== null) return;
    setPending(choice ?? -1);
    setError(null);
    try {
      const res = await fetch(`/api/weekly/${pick.id}/vote`, choice === null
        ? { method: "DELETE" }
        : { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ choice }) });
      const body = (await res.json()) as WeeklyResponse & { message?: string };
      if (!res.ok || !body.pick) throw new Error(typeof body.message === "string" ? body.message : en ? "Couldn't save." : "저장하지 못했습니다.");
      setPick(body.pick);
    } catch (e) {
      setError(e instanceof Error ? e.message : en ? "Couldn't save. Try again in a moment." : "저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
    } finally {
      setPending(null);
    }
  };

  const copyLink = async () => {
    const url = `${/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) ? window.location.origin : "https://wishwind.org"}${en ? "/en" : ""}/weekly?utm_source=weekly`;
    const title = `${en ? "This week's case file" : "이번 주의 사건 파일"}: ${pick.case.title}`;
    const text = `${title}\nQ. ${pick.question}`;
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    const ok = await copyText(`${text}\n${url}`);
    if (!ok) {
      setError(en ? "Couldn't copy the link." : "링크를 복사하지 못했습니다.");
      return;
    }
    setError(null);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <section aria-labelledby="weekly-title" className="wk">
      {/* 서류철 탭 */}
      <div className="wk-tab">
        <span className="wk-tab-tape" aria-hidden="true" />
        <span className="font-display">{en ? "This week's case file" : "이번 주의 사건 파일"}</span>
        <small>{weekRangeLabel(pick.weekStart, pick.weekEnd, lang)}</small>
      </div>

      <div className="wk-folder">
        <div className="wk-paper">
          {/* 왼쪽: 사건 */}
          <div className="wk-case">
            <span className={solved ? "wk-stamp wk-stamp-solved" : "wk-stamp"} aria-hidden="true">{solved ? (en ? "Solved" : "해결") : (en ? "Unsolved" : "미제")}</span>
            <h2 id="weekly-title" className="font-display wk-title">
              <Link href={caseHref}>{pick.case.title}</Link>
            </h2>
            <p className="wk-meta">
              {[L.country[caseRoomCountry(pick.case.country)], L.category[pick.case.category], pick.case.occurredAt?.slice(0, 4) && `${pick.case.occurredAt.slice(0, 4)}${en ? "" : "년"}`].filter(Boolean).join(", ")}
            </p>
            <p className="wk-summary">{pick.case.summary}</p>
            {pick.note && <p className="wk-note">{pick.note}</p>}
            <div className="wk-actions">
              <Link href={caseHref} className="wk-open">
                {en ? "Open the case file" : "사건 파일 열기"}
                <LuArrowRight aria-hidden className="size-4" />
              </Link>
              <button type="button" onClick={() => void copyLink()} className="wk-share">
                {copied ? <LuCheck aria-hidden className="size-4" /> : <LuShare2 aria-hidden className="size-4" />}
                {copied ? (en ? "Link copied" : "링크를 복사했어요") : (en ? "Share" : "친구에게 묻기")}
              </button>
            </div>
          </div>

          {/* 오른쪽: 이번 주 질문 하나 */}
          <div className="wk-q">
            <span className="wk-q-tape" aria-hidden="true" />
            <p className="wk-question">
              <span className="wk-q-mark" aria-hidden="true">Q</span>
              <span className="font-display">{pick.question}</span>
            </p>

            <ul className="wk-choices" aria-live="polite">
              {pick.choices.map((choice, i) => {
                if (!voted) {
                  return (
                    <li key={i}>
                      <button type="button" onClick={() => void send(i)} disabled={pending !== null} className="wk-choice">
                        <span className="wk-letter" aria-hidden="true">{String.fromCharCode(65 + i)}</span>
                        <span className="min-w-0 flex-1">{pending === i ? (en ? "Saving…" : "남기는 중…") : choice}</span>
                      </button>
                    </li>
                  );
                }
                const n = pick.votes![i] ?? 0;
                const p = percent(n, pick.total);
                const mine = pick.myChoice === i;
                return (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => !mine && void send(i)}
                      disabled={pending !== null}
                      aria-pressed={mine}
                      className={mine ? "wk-result is-mine" : i === leader ? "wk-result is-leader" : "wk-result"}
                    >
                      <span aria-hidden className="wk-bar" style={{ width: `${p}%` }} />
                      <span className="wk-result-row">
                        <span className="wk-letter" aria-hidden="true">{mine ? <LuCheck className="size-3.5" /> : String.fromCharCode(65 + i)}</span>
                        <span className="min-w-0 flex-1">
                          {pending === i ? (en ? "Saving…" : "바꾸는 중…") : choice}
                          {mine && <span className="sr-only">{en ? " (your pick)" : " (내 선택)"}</span>}
                        </span>
                        <b className="tabular-nums">{p}%</b>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {error && <p role="alert" className="wk-error">{error}</p>}

            <p className="wk-count">
              <LuUsers aria-hidden className="size-3.5" />
              {pick.total > 0 ? (en ? <><b>{fmt(pick.total)}</b> people have picked so far</> : <>지금까지 <b>{fmt(pick.total)}명</b>이 골랐어요</>) : (en ? "Be the first to pick" : "첫 번째로 골라 주세요")}
              {!voted && <span className="wk-hint">{en ? "Pick one to see what others chose" : "고르면 다른 사람들의 선택이 보여요"}</span>}
              {voted && (
                <button type="button" onClick={() => void send(null)} disabled={pending !== null} className="wk-undo">
                  <LuUndo2 aria-hidden className="size-3.5" />
                  {pending === -1 ? (en ? "Cancelling…" : "취소하는 중…") : en ? "Cancel my pick" : "선택 취소"}
                </button>
              )}
            </p>
            {voted && <p className="wk-change-hint">{en ? "Tap another option to change your pick." : "다른 보기를 누르면 바꿀 수 있어요."}</p>}

            {voted && (
              <div className="wk-after">
                <Link href={`${caseHref}#questions`} className="wk-note-link">
                  {en ? "Leave a case note on why you think so" : "왜 그렇게 생각하는지 수사 노트로 남기기"}
                  <LuArrowRight aria-hidden className="size-4" />
                </Link>
                <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer noopener" className="wk-insta">
                  <FaInstagram aria-hidden className="size-3.5" />
                  {en ? "See the results with us on Instagram on Friday" : "금요일에 인스타그램에서 결과를 함께 봐요"}
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
