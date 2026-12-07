"use client";

import { useEffect, useState, type FormEvent } from "react";
import { LuChevronDown, LuFlag, LuHeart, LuLock, LuNotebookPen, LuPencilLine, LuSearch, LuTrash2 } from "react-icons/lu";
import "./case-paper.css";
import { useLocale } from "@/i18n/client";
import type {
  CaseNoteAnswer,
  CaseNoteSaveResult,
  CaseNotesState,
  UnsolvedQuestion,
  UserContentStatus,
} from "@/lib/cases/types";

const ANSWER_MAX = 500;
const QUESTION_MAX = 200;

const TEXT = {
  ko: {
    status: {
      HELD: "확인이 필요한 글이라 검토 후 공개됩니다.",
      BLOCKED: "공개되지 않은 글입니다. 내용을 고쳐 다시 남길 수 있습니다.",
      HIDDEN: "신고가 누적되어 숨겨진 글입니다.",
    } as Partial<Record<UserContentStatus, string>>,
    failedRetry: "처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
    failed: "처리하지 못했습니다.",
    reported: "신고했습니다",
    report: "신고",
    empathy: "공감해요",
    uncertain: "지금 자료만으로는 판단하기 어렵습니다.",
    uncertainButton: "지금 자료만으로는 판단하기 어렵다",
    confirmDelete: "내 노트를 지울까요? 받은 공감도 함께 사라지고, 다른 사람의 노트는 다시 가려집니다.",
    deleteFailed: "지우지 못했습니다.",
    delete: "지우기",
    reviewing: "검토 중입니다",
    noPointsSolved: "정리된 생각해볼 점이 아직 없습니다.",
    noQuestions: "남은 질문이 없습니다.",
    solvedIntro: "수사·재판은 끝났지만, 함께 돌아볼 이야기입니다.",
    readOnly: "아직 검토 중인 사건이라 수사 노트를 받지 않습니다. 사건이 공개되면 답변을 남길 수 있습니다.",
    loadFailed: "수사 노트를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
    openWithCount: (n: string) => `내 생각 남기고 ${n}명의 노트 보기`,
    openFirst: "내 생각 적어 보기",
    myNote: "내 수사 노트",
    leaveThought: "내 생각 남기기 (선택)",
    guide: "자료를 바탕으로 생각을 남겨 주세요. 판단을 유보해도 괜찮습니다.",
    placeholder: "이 질문에 대한 내 생각을 적어 주세요. 특정인을 범인으로 단정하는 글은 남길 수 없습니다.",
    editNote: "노트 수정하기",
    saveNote: "수사 노트 남기기",
    confirmEdit: (n: string) => `노트를 수정하면 받은 공감 ${n}개가 사라집니다. 수정할까요?`,
    notEdited: "수정하지 않았습니다.",
    myEmpathy: (n: string) => `${n}명이 내 노트에 공감했습니다.`,
    disclaimer: "아래 글은 이용자가 남긴 의견이며 위시윈드의 입장이나 확인된 사실을 뜻하지 않습니다.",
    thinkFirst: "다른 사람의 의견을 보기 전에, 곰곰이 한번 생각해 보세요. 내 노트를 남기면",
    unlockCount: (n: string) => ` 다른 사람의 노트 ${n}개가 열립니다.`,
    unlock: " 다른 사람의 노트가 열립니다.",
    noComments: "노트에는 댓글을 달 수 없습니다. 생각이 다르면 내 노트로 남겨 주세요.",
    userQuestions: "수사관들의 질문",
    countSuffix: (n: string) => `${n}개`,
    curious: "나도 궁금합니다",
    oneQuestion: "질문은 사건마다 하나만 남길 수 있습니다.",
    askOpen: "궁금한 점 남기기",
    askLabel: "궁금한 점 추가하기",
    askPlaceholder: "이 사건에서 더 밝혀졌으면 하는 점을 질문으로 남겨 주세요.",
    askSubmit: "질문 남기기",
  },
  en: {
    status: {
      HELD: "This post needs a check and will appear after review.",
      BLOCKED: "This post isn't public. You can edit it and post again.",
      HIDDEN: "This post was hidden after repeated reports.",
    } as Partial<Record<UserContentStatus, string>>,
    failedRetry: "Something went wrong. Please try again in a moment.",
    failed: "Something went wrong.",
    reported: "Reported",
    report: "Report",
    empathy: "Agree",
    uncertain: "It's hard to judge from the records available now.",
    uncertainButton: "Hard to judge from current records",
    confirmDelete: "Delete your note? Its agrees will be lost and other people's notes will be hidden again.",
    deleteFailed: "Couldn't delete it.",
    delete: "Delete",
    reviewing: "Under review",
    noPointsSolved: "No points to reflect on yet.",
    noQuestions: "No open questions.",
    solvedIntro: "The investigation and trial are over, but these are worth looking back on together.",
    readOnly: "This case is still being reviewed, so notes are closed. You can answer once it is published.",
    loadFailed: "Couldn't load the notes. Please try again in a moment.",
    openWithCount: (n: string) => `Share your view and see ${n} notes`,
    openFirst: "Write your view",
    myNote: "My note",
    leaveThought: "Share your view (optional)",
    guide: "Base your view on the records. It's fine to hold off on judging.",
    placeholder: "Write what you think about this question. Posts that name someone as the culprit can't be posted.",
    editNote: "Update note",
    saveNote: "Post note",
    confirmEdit: (n: string) => `Updating your note will remove its ${n} agrees. Update anyway?`,
    notEdited: "Not updated.",
    myEmpathy: (n: string) => `${n} people agreed with your note.`,
    disclaimer: "The notes below are users' opinions, not Wishwind's position or confirmed facts.",
    thinkFirst: "Before reading others' views, take a moment to think it through. Once you post your note,",
    unlockCount: (n: string) => ` ${n} other notes will open.`,
    unlock: " other people's notes will open.",
    noComments: "Notes can't be replied to. If you see it differently, post your own note.",
    userQuestions: "Questions from readers",
    countSuffix: (n: string) => n,
    curious: "I want to know too",
    oneQuestion: "You can ask one question per case.",
    askOpen: "Ask a question",
    askLabel: "Add a question",
    askPlaceholder: "Ask what you'd like to see uncovered in this case.",
    askSubmit: "Post question",
  },
};
function useTx() {
  const locale = useLocale();
  const en = locale === "en";
  return { tx: TEXT[en ? "en" : "ko"], num: (n: number) => n.toLocaleString(en ? "en-US" : "ko-KR") };
}

async function send<T>(path: string, method: "PUT" | "POST", body: unknown, fallback: string) {
  const res = await fetch(path, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const data = (await res.json()) as T & { message?: string | string[] };
  if (!res.ok) {
    throw new Error(
      typeof data.message === "string" ? data.message : fallback,
    );
  }
  return data;
}

function ReportButton({ onReport }: { onReport: () => Promise<void> }) {
  const { tx } = useTx();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={done}
      onClick={() => onReport().then(() => setDone(true))}
      className="inline-flex min-h-8 items-center gap-1 text-xs text-subtle hover:text-brand-fg disabled:cursor-default"
    >
      <LuFlag aria-hidden className="size-3" />
      {done ? tx.reported : tx.report}
    </button>
  );
}

/** 다른 사람 노트 한 장. 댓글은 없고, 공감해요와 신고만 */
function OtherNote({
  note,
  onEmpathy,
  onReport,
}: {
  note: CaseNoteAnswer;
  onEmpathy: () => Promise<void>;
  onReport: () => Promise<void>;
}) {
  const { tx, num } = useTx();
  const [pending, setPending] = useState(false);
  return (
    <li className="rounded-lg bg-background p-3 text-sm leading-6">
      <p className="text-xs font-semibold text-subtle">{note.nickname}</p>
      <p className="mt-1 break-words whitespace-pre-wrap">{note.body}</p>
      <div className="mt-1 flex items-center justify-between gap-3">
        <button
          type="button"
          aria-pressed={note.empathizedByMe}
          disabled={note.empathizedByMe || pending}
          onClick={() => {
            setPending(true);
            onEmpathy().finally(() => setPending(false));
          }}
          className="inline-flex min-h-8 items-center gap-1 rounded-full border border-line px-3 text-xs font-semibold text-muted enabled:hover:border-brand/60 enabled:hover:text-brand-fg disabled:cursor-default aria-pressed:border-brand/40 aria-pressed:text-brand-fg"
        >
          <LuHeart aria-hidden className={`size-3.5 ${note.empathizedByMe ? "fill-current" : ""}`} />
          {tx.empathy}
          {note.empathyCount > 0 && <span className="font-normal tabular-nums">{num(note.empathyCount)}</span>}
        </button>
        <ReportButton onReport={onReport} />
      </div>
    </li>
  );
}

function NoteForm({
  label,
  guide,
  placeholder,
  submitLabel,
  max,
  initial,
  onSubmit,
  onDelete,
  allowUncertain = false,
  openLabel,
}: {
  /** 있으면 처음엔 이 이름의 버튼만 보이고, 누르면 쓰는 칸이 펼쳐짐 (글이 길어 보이지 않게) */
  openLabel?: string;
  label: string;
  /** 쓰는 칸 위의 안내 한 줄 */
  guide?: string;
  placeholder: string;
  submitLabel: string;
  max: number;
  initial: string;
  onSubmit: (body: string) => Promise<string>;
  /** 내가 이미 남긴 노트일 때만: 지우기 */
  onDelete?: () => Promise<void>;
  allowUncertain?: boolean;
}) {
  const { tx } = useTx();
  const [body, setBody] = useState(initial);
  const [open, setOpen] = useState(!openLabel || !!initial);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      setMessage(await onSubmit(body));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : tx.failed);
    } finally {
      setPending(false);
    }
  };

  if (!open) {
    return (
      <button type="button" className="cq-open" onClick={() => setOpen(true)}>
        <LuPencilLine aria-hidden className="size-4" />
        {openLabel}
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-3">
      <label className="text-sm font-semibold">
        {label}
        {guide && <span className="mt-1 block text-xs font-normal leading-5 text-muted">{guide}</span>}
        <textarea
          value={body}
          maxLength={max}
          rows={3}
          autoFocus={!!openLabel && !initial}
          placeholder={placeholder}
          onChange={(e) => setBody(e.target.value)}
          className="mt-2 w-full resize-y rounded-lg border border-line bg-background p-3 text-base font-normal leading-6 outline-none focus-visible:ring-4 focus-visible:ring-brand/25"
        />
      </label>
      {allowUncertain && !body.trim() && <button type="button" onClick={() => setBody(tx.uncertain)} className="mt-2 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-muted hover:border-brand/60 hover:text-foreground">{tx.uncertainButton}</button>}
      <div className="mt-1 flex items-center justify-between gap-3">
        <span className="text-xs text-subtle">
          {body.length}/{max}
        </span>
        <span className="flex items-center gap-2">
          {onDelete && (
            <button
              type="button"
              disabled={pending}
              onClick={async () => {
                if (!window.confirm(tx.confirmDelete)) return;
                setPending(true);
                setMessage(null);
                try {
                  await onDelete();
                } catch (error) {
                  setMessage(error instanceof Error ? error.message : tx.deleteFailed);
                  setPending(false);
                }
              }}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-line px-3 text-sm text-muted hover:border-brand/60 hover:text-brand-fg disabled:opacity-50"
            >
              <LuTrash2 aria-hidden className="size-4" />
              {tx.delete}
            </button>
          )}
        <button
          type="submit"
          disabled={pending || body.trim().length === 0}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <LuNotebookPen aria-hidden className="size-4" />
          {pending ? tx.reviewing : submitLabel}
        </button>
        </span>
      </div>
      <p aria-live="polite" className="mt-2 text-sm text-brand-fg empty:hidden">
        {message}
      </p>
    </form>
  );
}

/** 질문 목록과 수사 노트. 내 노트를 남긴 뒤에만 다른 사람의 노트를 보여 줌 */
export function CaseNotes({
  slug,
  solved,
  questions,
  readOnly = false,
}: {
  slug: string;
  solved: boolean;
  questions: UnsolvedQuestion[];
  /** 공개 전 미리보기에서는 수사 노트를 받지 않음 */
  readOnly?: boolean;
}) {
  const { tx, num } = useTx();
  const [notes, setNotes] = useState<CaseNotesState | null>(null);
  const [failed, setFailed] = useState(false);
  const base = `/api/case-notes/${encodeURIComponent(slug)}`;

  useEffect(() => {
    if (readOnly) return;
    const controller = new AbortController();
    fetch(base, { signal: controller.signal, cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`수사 노트 조회 실패 ${res.status}`);
        return res.json() as Promise<CaseNotesState>;
      })
      .then(setNotes)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [base, readOnly]);

  const save = async (path: string, method: "PUT" | "POST", body: string) => {
    const saved = await send<CaseNoteSaveResult>(`${base}${path}`, method, { body }, tx.failedRetry);
    setNotes(saved.notes);
    return saved.result.message;
  };
  const removeAnswer = async (questionId: string) => {
    setNotes(await send<CaseNotesState>(`${base}/answers/${questionId}/delete`, "POST", undefined, tx.failedRetry));
  };
  const report = async (target: "answer" | "question", id: string) => {
    await send(`${base}/reports`, "POST", { target, id }, tx.failedRetry);
  };
  const curious = async (id: string) => {
    setNotes(await send<CaseNotesState>(`${base}/questions/${id}/curious`, "PUT", undefined, tx.failedRetry));
  };
  const empathy = async (answerId: string) => {
    try {
      setNotes(await send<CaseNotesState>(`${base}/answers/${answerId}/empathy`, "PUT", undefined, tx.failedRetry));
    } catch {
      // 이미 눌렀거나 숨겨진 글이면 조용히 무시
    }
  };

  if (questions.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-subtle">
        {solved ? tx.noPointsSolved : tx.noQuestions}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {solved && (
        <p className="text-sm text-subtle">{tx.solvedIntro}</p>
      )}
      {readOnly && (
        <p className="rounded-lg border border-line bg-surface px-3 py-2 text-sm text-subtle">
          {tx.readOnly}
        </p>
      )}
      {failed && (
        <p role="alert" className="text-sm text-brand-fg">
          {tx.loadFailed}
        </p>
      )}
      <ul className="space-y-3">
        {questions.map((q) => {
          const note = notes?.questions.find((n) => n.questionId === q.id);
          const others = note?.answers.filter((a) => !a.isMine) ?? [];
          const hiddenCount = note && !note.unlocked ? Math.max(0, note.answerCount - others.length) : 0;
          return (
            <li key={q.id} className="cq-card">
              <span className="cq-tape" aria-hidden="true" />
              <p className="cq-q">
                <span className="cq-mark" aria-hidden="true">Q</span>
                <span>{q.question}</span>
              </p>
              {q.description && <p className="cq-desc">{q.description}</p>}
              {q.isResolved && q.answer && <p className="cq-answer"><b>A.</b> {q.answer}</p>}
              {note && (
                <div className="pt-1">
                  {note.mine && tx.status[note.mine.status] && (
                    <p className="mt-2 text-sm text-brand-fg">{tx.status[note.mine.status]}</p>
                  )}
                  {note.mine?.status !== "HIDDEN" && (
                    <NoteForm
                      key={note.mine?.body ?? "new"}
                      openLabel={note.answerCount > 0 ? tx.openWithCount(num(note.answerCount)) : tx.openFirst}
                      label={note.mine ? tx.myNote : tx.leaveThought}
                      guide={tx.guide}
                      allowUncertain={!note.mine}
                      placeholder={tx.placeholder}
                      submitLabel={note.mine ? tx.editNote : tx.saveNote}
                      max={ANSWER_MAX}
                      initial={note.mine?.body ?? ""}
                      onSubmit={async (body) => {
                        const received = note.mine?.empathyCount ?? 0;
                        if (
                          received > 0 &&
                          body.trim() !== note.mine?.body &&
                          !window.confirm(tx.confirmEdit(num(received)))
                        ) {
                          return tx.notEdited;
                        }
                        return save(`/answers/${q.id}`, "PUT", body);
                      }}
                      onDelete={note.mine ? () => removeAnswer(q.id) : undefined}
                    />
                  )}
                  {note.mine && note.mine.status === "PUBLISHED" && note.mine.empathyCount > 0 && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-brand-fg">
                      <LuHeart aria-hidden className="size-3.5 fill-current" />
                      {tx.myEmpathy(num(note.mine.empathyCount))}
                    </p>
                  )}
                  {others.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      <li className="text-xs leading-5 text-muted">{tx.disclaimer}</li>
                      {others.map((a) => (
                        <OtherNote
                          key={a.id}
                          note={a}
                          onEmpathy={() => empathy(a.id)}
                          onReport={() => report("answer", a.id)}
                        />
                      ))}
                    </ul>
                  )}
                  {!note.unlocked && note.answerCount > 0 && (
                    <p className="cq-lock">
                      <LuLock aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                      <span>
                        {tx.thinkFirst}
                        {hiddenCount > 0 ? tx.unlockCount(num(hiddenCount)) : tx.unlock}
                      </span>
                    </p>
                  )}
                  {note.unlocked && others.length > 0 && (
                    <p className="mt-2 text-[0.6875rem] text-subtle">
                      {tx.noComments}
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {notes?.canAsk && (
        <details className="cq-more">
          <summary>
            <LuSearch aria-hidden className="size-4 text-brand-fg" />
            {tx.userQuestions}
            {notes.userQuestions.length > 0 && <small>{tx.countSuffix(num(notes.userQuestions.length))}</small>}
            <LuChevronDown aria-hidden className="cq-caret size-4 text-muted" />
          </summary>
          <div className="cq-more-body">
          {notes.userQuestions.length > 0 && (
            <ul className="mt-3 space-y-2">
              {notes.userQuestions.map((q) => (
                <li key={q.id} className="rounded-lg bg-background p-3 text-sm leading-6">
                  <p className="break-words whitespace-pre-wrap">{q.body}</p>
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      aria-pressed={q.curiousByMe}
                      disabled={q.curiousByMe || q.isMine}
                      onClick={() => curious(q.id)}
                      className="min-h-8 rounded-full border border-line px-3 text-xs font-semibold text-muted enabled:hover:border-brand/60 enabled:hover:text-brand-fg disabled:cursor-default"
                    >
                      {tx.curious} {num(q.curiousCount)}
                    </button>
                    {!q.isMine && <ReportButton onReport={() => report("question", q.id)} />}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {notes.myQuestion?.status === "PUBLISHED" ? (
            <p className="mt-3 text-xs text-subtle">{tx.oneQuestion}</p>
          ) : notes.myQuestion?.status === "HIDDEN" ? (
            <p className="mt-3 text-sm text-brand-fg">{tx.status.HIDDEN}</p>
          ) : (
            <>
              {notes.myQuestion && (
                <p className="mt-3 text-sm text-brand-fg">{tx.status[notes.myQuestion.status]}</p>
              )}
              <NoteForm
                key={notes.myQuestion?.body ?? "new-question"}
                openLabel={tx.askOpen}
                label={tx.askLabel}
                placeholder={tx.askPlaceholder}
                submitLabel={tx.askSubmit}
                max={QUESTION_MAX}
                initial={notes.myQuestion?.body ?? ""}
                onSubmit={(body) => save("/questions", "POST", body)}
              />
            </>
          )}
          </div>
        </details>
      )}
    </div>
  );
}
