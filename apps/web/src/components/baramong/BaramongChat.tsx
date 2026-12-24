"use client";

import Image from "next/image";
import Link from "@/i18n/Link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LuArrowRight, LuArrowUp, LuX } from "react-icons/lu";
import { stripLocale } from "@/i18n/config";
import { useLocale } from "@/i18n/client";
import type { Chip, Intent, Reply } from "@/lib/baramong/answer";
import "./baramong.css";

type Msg = { id: number; from: "me" | "bara"; text: string; reply?: Reply };

/** 바라몽이 답을 못 찾았을 때, 물어본 말을 그대로 문의로 넘김 */
async function sendInquiry(body: string) {
  const res = await fetch("/api/inquiries", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind: "QUESTION", body }),
  });
  if (!res.ok) throw new Error("failed");
}

export const openBaramong = (intent?: Intent) => window.dispatchEvent(new CustomEvent("baramong:open", { detail: { intent } }));

/** 바라몽 채팅: 정해진 질문과 낱말 검색으로 우리 기록에서만 답함 (AI 없음) */
export function BaramongChat() {
  const path = stripLocale(usePathname());
  const en = useLocale() === "en";
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const seq = useRef(0);
  const greeted = useRef(false);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const ask = useCallback(async (q: string, intent?: Intent) => {
    const id = ++seq.current;
    if (q) setMsgs((m) => [...m, { id, from: "me", text: q }]);
    setBusy(true);
    const started = Date.now();
    let reply: Reply;
    try {
      const res = await fetch("/api/baramong", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q, intent, lang: en ? "en" : "ko" }) });
      reply = (await res.json()) as Reply;
    } catch {
      reply = { text: en ? "I couldn't reach the archive just now." : "지금은 기록실에 닿지 못했어요. 잠시 뒤에 다시 물어봐 줄래요?" };
    }
    const wait = 450 - (Date.now() - started);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    setMsgs((m) => [...m, { id: ++seq.current, from: "bara", text: reply.text, reply }]);
    setBusy(false);
  }, [en]);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const intent = (e as CustomEvent<{ intent?: Intent }>).detail?.intent;
      setOpen(true);
      if (!greeted.current) { greeted.current = true; void ask("", intent ?? "hello"); }
      else if (intent) void ask("", intent);
    };
    window.addEventListener("baramong:open", onOpen);
    return () => window.removeEventListener("baramong:open", onOpen);
  }, [ask]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => { if (window.matchMedia("(min-width: 768px)").matches) input.current?.focus(); }, 300);
    return () => { window.removeEventListener("keydown", onKey); clearTimeout(t); };
  }, [open]);

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); }, [msgs, busy]);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (open) return;
    const t = window.setTimeout(() => { setMsgs([]); setText(""); setBusy(false); greeted.current = false; }, 400);
    return () => clearTimeout(t);
  }, [open]);

  if (path.startsWith("/admin")) return null;

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const q = text.trim();
    if (!q || busy) return;
    setText("");
    void ask(q);
  };
  const tapChip = (c: Chip) => { if (!busy) void ask(c.label, c.intent); };
  const lastBara = [...msgs].reverse().find((m) => m.from === "bara");
  const lastMine = [...msgs].reverse().find((m) => m.from === "me")?.text ?? "";

  const passOn = async () => {
    const body = lastMine.trim();
    if (sending || body.length < 5) return;
    setSending(true);
    try {
      await sendInquiry(body);
      setMsgs((m) => [...m, { id: ++seq.current, from: "bara", text: en ? "Passed it on. You can read the reply on the contact page in this browser." : "사람에게 전해 뒀어요. 답변은 이 브라우저로 문의 페이지에 오면 볼 수 있어요.", reply: { text: "", link: { href: "/contact", label: en ? "Go to the contact page" : "문의 페이지로" } } }]);
    } catch {
      setMsgs((m) => [...m, { id: ++seq.current, from: "bara", text: en ? "I couldn't pass it on just now. You can write to us directly here." : "지금은 전하지 못했어요. 문의 페이지에서 직접 남겨 주실래요?", reply: { text: "", link: { href: `/contact?q=${encodeURIComponent(body.slice(0, 300))}`, label: en ? "Write a message" : "문의·의견 남기기" } } }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="hv2-tokens">
      {path !== "/" && (
        <button type="button" className="bm-launch" data-hide={open || undefined} onClick={() => openBaramong()} aria-label={en ? "Ask Baramong" : "바라몽에게 물어보기"}>
          <Image src="/images/baramong-chat.webp" alt="" width={128} height={128} />
        </button>
      )}
      <div className="bm-scrim" data-open={open || undefined} onClick={() => setOpen(false)} aria-hidden />
      <section className="bm-sheet" data-open={open || undefined} role="dialog" aria-modal={open} aria-label={en ? "Chat with Baramong" : "바라몽과 이야기하기"} inert={!open}>
        <header className="bm-head">
          <Image src="/images/baramong-chat.webp" alt="" width={96} height={96} className="bm-head__face" />
          <div className="bm-head__t">
            <strong>{en ? "Baramong" : "바라몽"}</strong>
            <span>{en ? "Friend of the records" : "기록을 지키는 친구"}</span>
          </div>
          <button type="button" className="bm-close" onClick={() => setOpen(false)} aria-label={en ? "Close" : "닫기"}><LuX aria-hidden /></button>
        </header>
        <div className="bm-list" ref={list} aria-live="polite">
          {msgs.map((m) => m.from === "me" ? (
            <p key={m.id} className="bm-me">{m.text}</p>
          ) : (
            <div key={m.id} className="bm-bara">
              <p className="bm-bara__text">{m.text}</p>
              {m.reply?.cards?.map((c) => (
                <Link key={c.slug} href={`/cases?file=${encodeURIComponent(c.slug)}`} className="bm-card" onClick={() => setOpen(false)}>
                  <span className="bm-card__top"><span className="bm-card__meta">{c.meta}</span><span className="bm-card__stamp" style={{ color: c.stamp.color, borderColor: c.stamp.color }}>{c.stamp.label}</span></span>
                  <strong>{c.title}</strong>
                  <span className="bm-card__sum">{c.summary}</span>
                </Link>
              ))}
              {m.reply?.link && <Link href={m.reply.link.href} className="bm-go" onClick={() => setOpen(false)}>{m.reply.link.label} <LuArrowRight aria-hidden /></Link>}
              {m.reply?.offerInquiry && m.id === lastBara?.id && lastMine.trim().length >= 5 && (
                <button type="button" className="bm-pass" onClick={() => void passOn()} disabled={sending}>
                  {sending ? (en ? "Passing it on…" : "전하는 중…") : en ? "Pass this question on to us" : "이 질문 그대로 문의로 남기기"}
                </button>
              )}
            </div>
          ))}
          {busy && <p className="bm-typing" aria-label={en ? "Baramong is looking" : "바라몽이 찾는 중"}><i /><i /><i /></p>}
        </div>
        {lastBara?.reply?.chips && !busy && (
          <div className="bm-chips">
            {lastBara.reply.chips.map((c) => <button key={c.intent + c.label} type="button" onClick={() => tapChip(c)}>{c.label}</button>)}
          </div>
        )}
        <form className="bm-form" onSubmit={send}>
          <input ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={120} placeholder={en ? "Ask about a case, a place, a year…" : "사건 이름, 장소, 궁금한 것을 물어보세요"} aria-label={en ? "Your question" : "질문"} />
          <button type="submit" disabled={!text.trim() || busy} aria-label={en ? "Send" : "보내기"}><LuArrowUp aria-hidden /></button>
        </form>
        <p className="bm-note">{en ? "Baramong answers only from Wishwind's records." : "바라몽은 위시윈드에 모인 기록 안에서만 대답해요."}</p>
      </section>
    </div>
  );
}
