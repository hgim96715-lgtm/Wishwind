"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useLocale } from "@/i18n/client";

type Kind = "QUESTION" | "CORRECTION" | "FEEDBACK" | "REMOVAL";
type Status = "OPEN" | "ANSWERED" | "CLOSED";

interface MyInquiry {
  id: string;
  kind: Kind;
  status: Status;
  body: string;
  caseSlug: string | null;
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
  /** 관리자가 아직 보지 않아 고칠 수 있음 */
  editable: boolean;
}

const KINDS: { value: Kind; label: string; hint: string; en: string; enHint: string }[] = [
  { value: "QUESTION", label: "문의", hint: "궁금한 점", en: "Question", enHint: "Something you'd like to know" },
  { value: "FEEDBACK", label: "의견", hint: "사이트에 바라는 점", en: "Feedback", enHint: "Ideas for the site" },
  { value: "CORRECTION", label: "정정 요청", hint: "사건 기록에서 틀린 내용", en: "Correction", enHint: "Something wrong in a case file" },
  { value: "REMOVAL", label: "삭제·비공개 요청", hint: "피해자·유족·당사자", en: "Removal request", enHint: "Victims, families, people involved" },
];
const KIND_LABEL: Record<Kind, string> = { QUESTION: "문의", CORRECTION: "정정 요청", FEEDBACK: "의견", REMOVAL: "삭제·비공개 요청" };
const KIND_LABEL_EN: Record<Kind, string> = { QUESTION: "Question", CORRECTION: "Correction", FEEDBACK: "Feedback", REMOVAL: "Removal request" };
const STATUS_LABEL: Record<Status, string> = { OPEN: "확인 중", ANSWERED: "답변 완료", CLOSED: "확인 완료" };
const STATUS_LABEL_EN: Record<Status, string> = { OPEN: "Being reviewed", ANSWERED: "Answered", CLOSED: "Reviewed" };
const MAX = 2000;
const dateFmt = { ko: new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium" }), en: new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }) };
const FAIL = { ko: "보내지 못했습니다. 잠시 뒤 다시 시도해 주세요.", en: "Couldn't send. Please try again in a moment." };
const MAIL = "wishwind.log@gmail.com";

/** 주소를 통째로 붙여 넣어도 사건 주소만 골라냄. 골라내지 못하면 null (적은 내용은 본문에 함께 보냄) */
function toCaseSlug(input: string) {
  const text = input.trim().split(/[?#]/)[0].replace(/\/+$/, "");
  const last = text.split("/").pop() ?? "";
  const slug = decodeURIComponent(last).toLowerCase();
  return /^[a-z0-9-]{1,200}$/.test(slug) ? slug : null;
}

export function ContactForm({ initialCase, initialKind, initialBody = "" }: { initialCase: string; initialKind?: Kind; initialBody?: string }) {
  const lang = useLocale();
  const en = lang === "en";
  const [kind, setKind] = useState<Kind>(initialKind ?? (initialCase ? "CORRECTION" : "QUESTION"));
  const [body, setBody] = useState(initialBody);
  const [caseSlug, setCaseSlug] = useState(initialCase);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [mine, setMine] = useState<MyInquiry[]>([]);

  useEffect(() => {
    fetch("/api/inquiries")
      .then((r) => (r.ok ? (r.json() as Promise<MyInquiry[]>) : []))
      .then(setMine)
      .catch(() => {});
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const typed = caseSlug.trim();
      const slug = typed ? toCaseSlug(typed) : null;
      // 사건 주소를 골라내지 못하면 적은 그대로 본문에 붙여 보냄 (형식이 안 맞는다고 막지 않음)
      const text = slug || !typed ? body : `${body}\n\n${en ? "Related case" : "관련 사건"}: ${typed}`.slice(0, MAX);
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, body: text, caseSlug: slug ?? undefined }),
      });
      const data = (await res.json()) as { message?: string | string[]; mine?: MyInquiry[] };
      if (!res.ok) {
        setMessage({ ok: false, text: typeof data.message === "string" && !en ? data.message : FAIL[lang] });
        return;
      }
      setMessage({ ok: true, text: en ? "Sent. Thank you." : typeof data.message === "string" ? data.message : "보냈습니다." });
      setBody("");
      setCaseSlug("");
      if (data.mine) setMine(data.mine);
    } catch {
      setMessage({ ok: false, text: FAIL[lang] });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <form onSubmit={submit} className="mt-8 space-y-4 rounded-xl border border-line bg-surface p-6">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">{en ? "What is this about?" : "어떤 내용인가요?"}</legend>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {KINDS.map((k) => (
              <label
                key={k.value}
                className={`cursor-pointer rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                  kind === k.value ? "border-foreground bg-background" : "border-line hover:border-foreground/40"
                }`}
              >
                <input
                  type="radio"
                  name="kind"
                  value={k.value}
                  checked={kind === k.value}
                  onChange={() => setKind(k.value)}
                  className="sr-only"
                />
                <span className="block font-medium">{en ? k.en : k.label}</span>
                <span className="block text-xs text-subtle">{en ? k.enHint : k.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {kind === "REMOVAL" && (
          <div className="rounded-lg border border-jade/30 bg-jade/5 px-4 py-3 text-sm leading-6 text-muted">
            <p className="font-semibold text-foreground">{en ? "We review these requests before anything else." : "이 요청은 다른 문의보다 먼저 확인합니다."}</p>
            <p className="mt-1">
              {en
                ? "Tell us which case (or whose information) and what you'd like taken down or hidden. We don't ask for proof of identity, and as a rule we hide the content first while we review it."
                : "어느 사건(또는 어느 분의 정보)인지, 어떤 부분을 내리거나 가려 주기를 바라는지 적어 주세요. 신분을 증명할 서류는 받지 않으며, 확인이 끝날 때까지 해당 내용을 먼저 비공개로 돌리는 것을 원칙으로 합니다."}
            </p>
          </div>
        )}
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{en ? "Message" : "내용"}</span>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
            minLength={5}
            maxLength={MAX}
            rows={7}
            placeholder={
              kind === "CORRECTION"
                ? en ? "What's different, and any article or source we can check." : "어느 부분이 어떻게 다른지, 확인할 수 있는 기사나 자료가 있다면 함께 알려 주세요."
                : kind === "REMOVAL"
                ? en ? "e.g. Please remove the victim's name and photo from the page on the ○○ case. You don't need to leave contact details." : "예: ○○ 사건 페이지의 피해자 이름과 사진을 내려 주세요. 연락처는 적지 않으셔도 됩니다."
                : en ? "Write freely. Please don't include personal details like your name or contact info." : "자유롭게 적어 주세요. 이름, 연락처 같은 개인정보는 적지 말아 주세요."
            }
            className="w-full rounded-md border border-line bg-white/60 px-3 py-2 text-sm outline-none focus:border-foreground/50"
          />
          <span className="mt-1 block text-right text-xs text-subtle">
            {body.length}/{MAX}
          </span>
        </label>
        {kind !== "FEEDBACK" && (
          <label className="block">
            <span className="mb-1 block text-sm font-medium">{en ? "Which case is this about? (optional)" : "어떤 사건에 대한 내용인가요? (선택)"}</span>
            <input
              value={caseSlug}
              onChange={(e) => setCaseSlug(e.target.value)}
              placeholder={en ? "Paste the page link, or just the case name" : "사건 페이지 주소를 붙여 넣거나 사건 이름을 적어도 돼요"}
              maxLength={200}
              className="w-full rounded-md border border-line bg-white/60 px-3 py-2 text-sm outline-none focus:border-foreground/50"
            />
          </label>
        )}
        {message && (
          <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-[#2f7a70]" : "text-clay-ink"}`}>
            {message.text}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-md bg-foreground px-5 py-3 text-sm font-semibold text-surface disabled:opacity-50 sm:w-auto"
        >
          {pending ? (en ? "Sending…" : "보내는 중…") : en ? "Send" : "보내기"}
        </button>
        <p className="text-xs leading-5 text-subtle">
          {en ? <>Your reply appears on this page when you come back in this browser. If you&apos;d rather be answered somewhere else, <a href={`mailto:${MAIL}`} className="font-semibold text-jade-ink hover:text-foreground">email us</a>.</> : <>답변은 이 브라우저로 이 페이지에 다시 오면 볼 수 있어요. 다른 곳에서 답을 받고 싶으면 <a href={`mailto:${MAIL}`} className="font-semibold text-jade-ink hover:text-foreground">메일</a>로 보내 주셔도 됩니다.</>}
        </p>
      </form>

      {mine.length > 0 && (
        <section className="mt-10" aria-labelledby="mine-title">
          <h2 id="mine-title" className="text-lg font-semibold">
            {en ? "Your messages" : "내가 보낸 글"}
          </h2>
          <p className="text-xs text-subtle">{en ? "Only messages sent from this browser are shown." : "이 브라우저에서 보낸 글만 보입니다."}</p>
          <ul className="mt-4 space-y-3">
            {mine.map((q) => (
              <MyInquiryItem key={q.id} item={q} onChange={setMine} en={en} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

async function call(path: string, body?: unknown, en = false) {
  const res = await fetch(path, {
    method: body === undefined ? "POST" : "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string | string[]; mine?: MyInquiry[] };
  if (!res.ok) throw new Error(typeof data.message === "string" && !en ? data.message : en ? "Something went wrong. Please try again in a moment." : "처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
  return data.mine ?? [];
}

/** 내가 보낸 글 한 장: 관리자가 보기 전이면 고치기, 언제든 지우기 */
function MyInquiryItem({ item: q, onChange, en }: { item: MyInquiry; onChange: (mine: MyInquiry[]) => void; en: boolean }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(q.body);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (task: () => Promise<MyInquiry[]>) => {
    setPending(true);
    setError(null);
    try {
      onChange(await task());
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : en ? "Something went wrong." : "처리하지 못했습니다.");
    } finally {
      setPending(false);
    }
  };

  return (
    <li className="rounded-xl border border-line bg-surface p-4 text-sm">
      <div className="flex items-center gap-2 text-xs text-muted">
        <span className="font-medium">{en ? KIND_LABEL_EN[q.kind] : KIND_LABEL[q.kind]}</span>
        <span>· {q.reply ? (en ? "Reply received" : "답변이 왔습니다") : q.editable ? (en ? "Not yet seen by us" : "관리자가 아직 보지 않았습니다") : en ? STATUS_LABEL_EN[q.status] : STATUS_LABEL[q.status]}</span>
        <span className="ml-auto">{dateFmt[en ? "en" : "ko"].format(new Date(q.createdAt))}</span>
      </div>
      {editing ? (
        <div className="mt-2">
          <textarea
            value={draft}
            maxLength={MAX}
            rows={4}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full resize-y rounded-lg border border-line bg-background p-3 text-sm leading-6 outline-none focus-visible:ring-4 focus-visible:ring-steel/20"
          />
          <div className="mt-2 flex justify-end gap-2">
            <button type="button" onClick={() => { setEditing(false); setDraft(q.body); }} className="rounded-lg px-3 py-1.5 text-xs text-muted hover:bg-black/5">
              {en ? "Cancel" : "취소"}
            </button>
            <button
              type="button"
              disabled={pending || draft.trim().length < 5}
              onClick={() => run(() => call(`/api/inquiries/${q.id}`, { body: draft }, en))}
              className="rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-surface disabled:opacity-50"
            >
              {pending ? (en ? "Saving…" : "저장 중입니다") : en ? "Save" : "수정하기"}
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-2 whitespace-pre-wrap break-words">{q.body}</p>
      )}
      {q.reply && (
        <div className="mt-3 rounded-lg bg-steel/8 p-3">
          <p className="text-xs font-semibold text-steel-ink">{en ? "Reply" : "답변"}</p>
          <p className="mt-1 whitespace-pre-wrap text-muted">{q.reply}</p>
        </div>
      )}
      {!editing && (
        <div className="mt-3 flex justify-end gap-3 text-xs text-subtle">
          {q.editable && (
            <button type="button" onClick={() => setEditing(true)} className="hover:text-foreground">
              {en ? "Edit" : "수정"}
            </button>
          )}
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (window.confirm(en ? "Delete this message? This can't be undone." : "보낸 글을 지울까요? 지우면 되돌릴 수 없습니다.")) {
                void run(() => call(`/api/inquiries/${q.id}/delete`, undefined, en));
              }
            }}
            className="hover:text-clay-ink"
          >
            {en ? "Delete" : "삭제"}
          </button>
        </div>
      )}
      {error && <p className="mt-2 text-xs text-clay-ink">{error}</p>}
    </li>
  );
}
