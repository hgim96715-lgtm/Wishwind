"use client";

import { useEffect, useRef, useState } from "react";
import { LuX } from "react-icons/lu";
import { useLocale } from "@/i18n/client";
import { weekRangeLabel, type WeeklyPick } from "@/lib/weekly/types";
import { WeeklyCaseFileCard } from "./WeeklyCaseFileCard";
import "./weekly.css";

/** 홈에서는 닫힌 서류철만 보여 주고, 누르면 사건 파일을 모달로 펼침 */
export function WeeklyCaseFolder({ initial }: { initial: WeeklyPick }) {
  const en = useLocale() === "en";
  const dialog = useRef<HTMLDialogElement>(null);
  const folder = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const solved = initial.case.status === "SOLVED";
  const fmt = (n: number) => n.toLocaleString(en ? "en-US" : "ko-KR");

  // 손가락 화면에는 hover가 없으니, 서류철이 화면에 들어올 때 한 번 살짝 열렸다 닫힘
  useEffect(() => {
    const el = folder.current;
    if (!el || !window.matchMedia("(hover: none)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      el.classList.add("is-peek");
      io.disconnect();
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) return;
    const html = document.documentElement.style;
    const prev = html.overflow;
    html.overflow = "hidden";
    return () => { html.overflow = prev; };
  }, [open]);

  return (
    <>
      <button ref={folder} type="button" className="wkf" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className="wkf-tab">
          <span className="font-display">{en ? "This week's case file" : "이번 주의 사건 파일"}</span>
          <small>{weekRangeLabel(initial.weekStart, initial.weekEnd, en ? "en" : "ko")}</small>
        </span>
        <span className="wkf-cover">
          <span className="wkf-tape" aria-hidden />
          <span className={solved ? "wk-stamp wk-stamp-solved" : "wk-stamp"} aria-hidden>{solved ? (en ? "Solved" : "해결") : (en ? "Unsolved" : "미제")}</span>
          <span className="wkf-title font-display">{initial.case.title}</span>
          <span className="wkf-q"><b aria-hidden>Q</b>{initial.question}</span>
          <span className="wkf-foot">
            <span className="wkf-date">{weekRangeLabel(initial.weekStart, initial.weekEnd, en ? "en" : "ko")}</span>
            <span>{initial.total > 0 ? (en ? `${fmt(initial.total)} people picked` : `${fmt(initial.total)}명이 골랐어요`) : (en ? "Be the first to pick" : "첫 번째로 골라 주세요")}</span>
            <span className="wkf-open">{en ? "Open the file" : "파일 열어 보기"}</span>
          </span>
        </span>
      </button>

      <dialog
        ref={dialog}
        className="wk-modal"
        aria-label={en ? "This week's case file" : "이번 주의 사건 파일"}
        onClose={() => setOpen(false)}
        onClick={(e) => { const t = e.target as HTMLElement; if (t === e.currentTarget || t.classList.contains("wk-modal__body")) setOpen(false); }}
      >
        {open && (
          <div className="wk-modal__body">
            <button type="button" className="wk-modal__close" onClick={() => setOpen(false)} aria-label={en ? "Close" : "닫기"}>
              <LuX aria-hidden className="size-5" />
            </button>
            <WeeklyCaseFileCard initial={initial} />
          </div>
        )}
      </dialog>
    </>
  );
}
