"use client";

import { useEffect, useMemo, useState } from "react";
import { loadWorkspace, saveWorkspace, type Workspace } from "@/app/admin/growth-workspace-actions";
import { Card, inputClass } from "@/components/admin/ui";

type Event = { id: string; date: string; title: string };
type Mark = { date: string; title: string; type: "기념일" | "릴스" | "인스타 피드" | "유튜브" };
const blankWorkspace: Workspace = { instagramGoal: "", youtubeGoal: "", siteGoal: "", experiment: "", observation: "" };
const weekday = ["일", "월", "화", "수", "목", "금", "토"];

export function MonthlyCalendar({ today, marks, unavailable }: { today: string; marks: Mark[]; unavailable: string[] }) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const [events, setEvents] = useState<Event[]>([]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    void loadWorkspace().then(result => {
      if (!live) return;
      if (!result.record) { setError(result.error ?? "직접 입력한 일정을 불러오지 못했습니다."); return; }
      setEvents(result.record.data?.calendarEvents ?? []); setReady(true);
    }).catch(() => { if (live) setError("직접 입력한 일정을 불러오지 못했습니다."); });
    return () => { live = false; };
  }, []);
  const [year, number] = month.split("-").map(Number);
  const firstDay = new Date(Date.UTC(year, number - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const formatted = (day: number) => `${month}-${String(day).padStart(2, "0")}`;
  const marksFor = (day: string) => marks.filter(item => item.type === "기념일" ? item.date === day.slice(5) : item.date === day);
  const byDay = useMemo(() => {
    const counts = new Set(events.map(event => event.date));
    for (let day = 1; day <= days; day++) if (marksFor(formatted(day)).length) counts.add(formatted(day));
    return counts;
  // marks and month determine the visible indicators.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, marks, month]);
  const changeMonth = (step: number) => {
    const d = new Date(Date.UTC(year, number - 1 + step, 1));
    const next = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    setMonth(next); setSelected(`${next}-01`);
  };
  async function persist(next: (current: Event[]) => Event[]) {
    setBusy(true); setError("");
    try {
      const current = await loadWorkspace();
      if (!current.record) throw new Error(current.error ?? "일정을 불러오지 못했습니다.");
      const plans = next(current.record.data?.calendarEvents ?? []);
      if (plans.length > 500) throw new Error("직접 입력 일정은 최대 500개까지 저장할 수 있습니다.");
      const result = await saveWorkspace({ ...(current.record.data ?? blankWorkspace), calendarEvents: plans }, current.record.revision);
      if (!result.record) throw new Error(result.error ?? "일정을 저장하지 못했습니다.");
      if (JSON.stringify(result.record.data?.calendarEvents) !== JSON.stringify(plans)) throw new Error("서버가 일정을 저장하지 못했습니다. API 배포 상태를 확인해 주세요.");
      setEvents(result.record.data?.calendarEvents ?? []); setTitle("");
    } catch (e) { setError(e instanceof Error ? e.message : "일정을 저장하지 못했습니다."); }
    finally { setBusy(false); }
  }
  const dayMarks = marksFor(selected);
  const dayEvents = events.filter(event => event.date === selected);
  return <Card>
    <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold text-jade-ink">운영 달력</p><h2 className="mt-1 font-display text-xl font-extrabold">이번 달의 기록</h2></div><span className="text-xs text-muted">한국 시간</span></div>
    <div className="mt-5 flex items-center justify-between"><button type="button" onClick={() => changeMonth(-1)} aria-label="이전 달" className="min-h-11 min-w-11 rounded-lg border border-line">←</button><h3 className="font-semibold">{year}년 {number}월</h3><button type="button" onClick={() => changeMonth(1)} aria-label="다음 달" className="min-h-11 min-w-11 rounded-lg border border-line">→</button></div>
    <div className="mt-3 grid grid-cols-7 text-center text-xs text-muted">{weekday.map(d => <span key={d} className="py-2">{d}</span>)}</div>
    <div className="grid grid-cols-7 gap-y-1 text-center">{Array.from({ length: firstDay }, (_, i) => <span key={`blank-${i}`} />)}{Array.from({ length: days }, (_, i) => { const date = formatted(i + 1); return <button type="button" key={date} onClick={() => setSelected(date)} aria-label={`${date}${byDay.has(date) ? " 일정 있음" : ""}`} aria-pressed={date === selected} className={`mx-auto flex min-h-11 w-full max-w-12 flex-col items-center justify-center rounded-xl text-sm ${date === selected ? "bg-jade-deep font-bold text-white" : date === today ? "border border-jade-ink font-bold" : "hover:bg-background/60"}`}><span>{i + 1}</span><span aria-hidden className={`mt-1 h-1 w-1 rounded-full ${byDay.has(date) ? date === selected ? "bg-white" : "bg-jade-ink" : "bg-transparent"}`} /></button>; })}</div>
    <div className="mt-5 border-t border-line pt-4"><h3 className="font-semibold">{Number(selected.slice(5, 7))}월 {Number(selected.slice(8))}일</h3><p className="mt-1 text-xs text-muted">기념일과 기록된 인스타 릴스·피드, 최근 수집한 유튜브 영상 최대 50개를 표시합니다.</p>{unavailable.length > 0 && <p className="mt-2 text-xs text-clay-ink">{unavailable.join("·")}을 불러오지 못했습니다.</p>}<ul className="mt-2 space-y-2">{dayMarks.map((item, i) => <li key={`${item.type}-${item.title}-${i}`} className="rounded-lg bg-background/40 p-3 text-sm"><span className="mr-2 text-xs font-semibold text-jade-ink">{item.type}</span>{item.title}</li>)}{dayEvents.map(item => <li key={item.id} className="flex items-start justify-between gap-2 rounded-lg bg-background/40 p-3 text-sm"><span className="break-words"><span className="mr-2 text-xs font-semibold text-jade-ink">직접 입력</span>{item.title}</span><button type="button" disabled={busy} onClick={() => void persist(current => current.filter(event => event.id !== item.id))} className="shrink-0 text-xs text-muted underline" aria-label={`${item.title} 삭제`}>삭제</button></li>)}</ul>{!dayMarks.length && !dayEvents.length && <p className="mt-2 text-sm text-muted">이 날짜에 표시할 일정이 없습니다.</p>}
      <form className="mt-4 flex gap-2" onSubmit={e => { e.preventDefault(); const value = title.trim(); if (value) void persist(current => [...current, { id: crypto.randomUUID(), date: selected, title: value }]); }}><label className="sr-only" htmlFor="calendar-title">선택한 날짜에 일정 추가</label><input id="calendar-title" value={title} onChange={e => setTitle(e.target.value)} maxLength={200} placeholder="일정 입력" disabled={!ready || busy} className={`${inputClass} min-w-0 flex-1`} /><button type="submit" disabled={!ready || busy || !title.trim()} className="shrink-0 rounded-lg bg-jade-deep px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">추가</button></form>{error && <p role="alert" className="mt-2 text-xs text-clay-ink">{error}</p>}
    </div>
  </Card>;
}
