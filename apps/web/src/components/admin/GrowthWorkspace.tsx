"use client";

import { useEffect, useState } from "react";
import { Card, inputClass } from "@/components/admin/ui";
import { loadWorkspace, saveWorkspace, type Workspace } from "@/app/admin/growth-workspace-actions";

const KEY = "wishwind-operations-workspace-v1";
const EMPTY: Workspace = { instagramGoal: "", youtubeGoal: "", siteGoal: "", experiment: "", observation: "", instagramMetric: "reelViews", youtubeMetric: "subscribers", siteMetric: "visitors7", instagramTarget: "", youtubeTarget: "", siteTarget: "", instagramStartedOn: "", youtubeStartedOn: "", siteStartedOn: "", mondayPlan: "바라몽 이야기", wednesdayPlan: "유튜브 롱폼 1편", dailyPlan: "유튜브 쇼츠 1편 · 인스타그램 릴스 1편" };
function normalizeWorkspace(record: Workspace | null): Workspace {
  const merged = { ...EMPTY, ...record };
  return {
    ...merged,
    publishingPlans: record?.publishingPlans ?? ([
      { schedule: "월요일", content: merged.mondayPlan ?? "" },
      { schedule: "수요일", content: merged.wednesdayPlan ?? "" },
      { schedule: "매일", content: merged.dailyPlan ?? "" },
    ]).filter(plan => plan.content.trim()),
  };
}

type Metrics = { reelViews: number | null; followers: number | null; subscribers: number | null; views30: number | null; visitors7: number | null; views7: number | null };
const GOALS = [
  { key: "instagramGoal", label: "인스타그램", placeholder: "예: 릴스 한 편 1,000회", metric: "instagramMetric", target: "instagramTarget", started: "instagramStartedOn", options: [{ value: "reelViews", label: "릴스 한 편 최고 조회", unit: "회" }, { value: "followers", label: "현재 팔로워", unit: "명" }] },
  { key: "youtubeGoal", label: "유튜브", placeholder: "예: 첫 구독자 10명", metric: "youtubeMetric", target: "youtubeTarget", started: "youtubeStartedOn", options: [{ value: "subscribers", label: "현재 구독자", unit: "명" }, { value: "views30", label: "최근 30일 조회", unit: "회" }] },
  { key: "siteGoal", label: "홈페이지", placeholder: "예: 최근 7일 방문 50명", metric: "siteMetric", target: "siteTarget", started: "siteStartedOn", options: [{ value: "visitors7", label: "최근 7일 일별 방문자 합", unit: "명" }, { value: "views7", label: "최근 7일 페이지 조회", unit: "회" }] },
] as const;
const today = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);

export function GrowthWorkspace({ metrics }: { metrics: Metrics }) {
  const [data, setData] = useState<Workspace>(EMPTY);
  const [saved, setSaved] = useState<Workspace>(EMPTY);
  const [legacy, setLegacy] = useState<Workspace | null>(null);
  const [revision, setRevision] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      let local: Workspace | null = null;
      try { const raw = localStorage.getItem(KEY); if (raw) { const parsed = JSON.parse(raw); const basic = Object.fromEntries(["instagramGoal", "youtubeGoal", "siteGoal", "experiment", "observation"].map(k => [k, typeof parsed[k] === "string" ? parsed[k] : ""])); if (Object.values(basic).some(Boolean)) local = { ...EMPTY, ...basic }; } } catch { /* 서버 기록은 계속 불러옴 */ }
      try {
        const result = await loadWorkspace();
        if (cancelled) return;
        if (!result.record) { setError(result.error ?? "기록을 불러오지 못했습니다."); return; }
        const initial = normalizeWorkspace(result.record.data);
        setData(initial); setSaved(initial); setRevision(result.record.revision); setUpdatedAt(result.record.updatedAt); setLegacy(local); setEditing(!result.record.data); setReady(true);
      } catch { if (!cancelled) setError("기록을 불러오지 못했습니다. 새로고침해 다시 시도해 주세요."); }
    })();
    return () => { cancelled = true; };
  }, []);
  function update(key: keyof Workspace, value: string) { setData(current => ({ ...current, [key]: value })); setMessage(""); }
  function updatePlan(index: number, field: "schedule" | "content", value: string) {
    setData(current => ({ ...current, publishingPlans: (current.publishingPlans ?? []).map((plan, i) => i === index ? { ...plan, [field]: value } : plan) }));
    setMessage("");
  }
  async function save() {
    if (data.publishingPlans?.some(plan => !plan.schedule.trim() || !plan.content.trim())) {
      setError("발행 목표의 일정과 내용을 모두 입력하거나 빈 항목을 삭제해 주세요."); return;
    }
    for (const goal of GOALS) {
      const target = data[goal.target] ?? "";
      if (target && !/^[1-9]\d{0,8}$/.test(target)) { setError("목표 수치는 1 이상의 정수로 입력해 주세요."); return; }
    }
    const next = { ...data };
    for (const goal of GOALS) {
      const changed = data[goal.key] !== saved[goal.key] || data[goal.metric] !== saved[goal.metric] || data[goal.target] !== saved[goal.target];
      if ((data[goal.key]?.trim() || data[goal.target]) && (!data[goal.started] || (changed && data[goal.started] === saved[goal.started]))) next[goal.started] = today();
    }
    setSaving(true); setError(""); setMessage("");
    try { const result = await saveWorkspace(next, revision); if (!result.record) { setError(result.error ?? "저장하지 못했습니다."); return; } const stored = normalizeWorkspace(result.record.data); setData(stored); setSaved(stored); setRevision(result.record.revision); setUpdatedAt(result.record.updatedAt); setEditing(false); setMessage("저장했습니다."); }
    catch { setError("저장하지 못했습니다. 입력한 내용은 이 화면에 남아 있습니다."); }
    finally { setSaving(false); }
  }
  return <div className="space-y-4">
    <Card className="border-jade-ink/30 bg-jade/5"><p className="text-xs font-semibold text-jade-ink">WISHWIND · 운영의 방향</p><h2 className="mt-2 text-lg font-semibold">사건을 기록하고, 기다리는 사람들을 함께 기억합니다</h2><p className="mt-2 text-sm leading-6 text-muted">출처와 사실관계를 확인해 인스타그램과 유튜브에서 이야기를 전하고, 사이트에서 더 자세한 기록을 만날 수 있도록 합니다.</p><div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm"><span>인스타그램 시작 <strong>2026. 11. 24.</strong></span><span>유튜브 시작 <strong>2026. 11. 30.</strong></span></div><div className="mt-5 border-t border-jade-ink/20 pt-4"><div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">콘텐츠 발행 목표</h3>{ready && !editing && <button type="button" onClick={() => { setEditing(true); setMessage(""); }} className="rounded-lg border border-line px-3 py-2 text-sm font-semibold">발행 목표 수정</button>}</div><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{(data.publishingPlans ?? []).map((plan, index) => <div key={index} className="min-w-0 rounded-lg border border-line bg-background/40 px-3 py-2.5 text-sm">{editing ? <><div className="flex items-center justify-between gap-2"><label className="min-w-0 flex-1"><span className="text-muted">일정</span><input disabled={!ready || saving} value={plan.schedule} onChange={e => updatePlan(index, "schedule", e.target.value)} maxLength={100} placeholder="예: 목요일" className={`${inputClass} mt-1`} /></label><button type="button" disabled={saving} aria-label={`${index + 1}번째 발행 목표 삭제`} onClick={() => setData(current => ({ ...current, publishingPlans: (current.publishingPlans ?? []).filter((_, i) => i !== index) }))} className="mt-5 rounded-lg border border-line px-3 py-2 text-xs">삭제</button></div><label className="mt-3 block"><span className="text-muted">발행 내용</span><textarea disabled={!ready || saving} value={plan.content} onChange={e => updatePlan(index, "content", e.target.value)} maxLength={500} rows={3} className={`${inputClass} mt-1 resize-y`} /></label></> : <><span className="text-muted">{plan.schedule}</span><p className="mt-1 whitespace-pre-wrap break-words font-semibold">{plan.content}</p></>}</div>)}</div>{!editing && !(data.publishingPlans?.length) && <p className="mt-3 text-sm text-muted">등록된 발행 목표가 없습니다.</p>}{editing && <button type="button" disabled={!ready || saving || (data.publishingPlans?.length ?? 0) >= 30} onClick={() => setData(current => ({ ...current, publishingPlans: [...(current.publishingPlans ?? []), { schedule: "", content: "" }] }))} className="mt-3 rounded-lg border border-line px-3 py-2 text-sm disabled:opacity-50">발행 목표 추가</button>}{editing && <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={!ready || saving} onClick={save} className="rounded-lg bg-jade-deep px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? "저장 중…" : "변경사항 저장"}</button><button type="button" disabled={saving} onClick={() => { setData(saved); setError(""); setEditing(false); }} className="rounded-lg border border-line px-4 py-2 text-sm">취소</button></div>}{message && <p role="status" className="mt-2 text-xs text-jade-ink">{message}</p>}{error && <p role="alert" className="mt-2 text-xs text-clay-ink">{error}</p>}</div></Card>
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">지금의 목표와 실험</h2><p className="mt-1 text-xs leading-5 text-muted">{updatedAt ? `마지막 저장 ${new Date(updatedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}` : "목표와 실험을 기록하면 다른 기기에서도 확인할 수 있습니다."}</p></div>{ready && !editing && <button type="button" onClick={() => { setEditing(true); setMessage(""); }} className="rounded-lg border border-line px-3 py-2 text-sm font-semibold">수정</button>}</div>
      {!editing && ready ? <>
        {!GOALS.some((goal) => data[goal.key]?.trim() || data[goal.target]) && !data.experiment.trim() && !data.observation.trim() && <p className="mt-4 text-sm text-muted">저장된 목표나 실험이 없습니다. 수정을 눌러 기록해 주세요.</p>}
        <div className="mt-4 grid gap-3 lg:grid-cols-3">{GOALS.filter((goal) => data[goal.key]?.trim() || data[goal.target]).map((goal) => { const selected = goal.options.find((option) => option.value === data[goal.metric]) ?? goal.options[0]; const current = metrics[selected.value]; const target = Number(data[goal.target]); const hasTarget = Number.isFinite(target) && target > 0; const progress = hasTarget && current !== null ? current / target * 100 : null; return <section key={goal.key} className="rounded-xl border border-line bg-background/40 p-4"><p className="text-xs font-semibold text-jade-ink">{goal.label}</p><h3 className="mt-2 break-words font-semibold">{data[goal.key] || "목표를 입력해 주세요"}</h3><p className="mt-2 text-xs text-muted">{data[goal.started] ? `설정일 ${data[goal.started]}` : "설정일 미기록"}</p>{hasTarget ? <><p className="mt-4 text-xs text-muted">{selected.label} · {selected.value === "reelViews" ? "기록된 릴스 중 최고 누적 조회" : selected.value === "visitors7" ? "같은 사람이 다른 날 방문하면 다시 집계" : selected.value === "views30" ? "유튜브 제공 기간 기준" : "현재 수집값"}</p><p className="mt-1 text-sm"><strong className="text-lg tabular-nums">{current === null ? "수집 대기" : current.toLocaleString("ko-KR")}</strong> <span className="text-muted">/ {target.toLocaleString("ko-KR")}{selected.unit}</span></p>{progress !== null && <><div className="mt-2 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-jade-deep" style={{ width: `${Math.min(progress, 100)}%` }} /></div><p className="mt-1 text-xs text-jade-ink">목표의 {Math.round(progress)}%</p></>}</> : <p className="mt-4 text-xs text-muted">진행률을 보려면 수정에서 지표와 목표 수치를 설정해 주세요.</p>}</section>; })}</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">{([["이번에 시도할 것", data.experiment], ["확인한 결과와 다음에 바꿀 점", data.observation]] as const).filter(([, value]) => value.trim()).map(([label, value]) => <div key={label} className="rounded-xl border border-line p-4"><p className="text-xs text-muted">{label}</p><p className="mt-2 whitespace-pre-wrap break-words text-sm">{value || "아직 기록하지 않았습니다."}</p></div>)}</div>
      </> : <div className="mt-4 space-y-4">{GOALS.map((goal) => <fieldset key={goal.key} disabled={!ready || saving} className="rounded-xl border border-line p-4"><legend className="px-1 text-sm font-semibold">{goal.label} 목표</legend><label className="block text-xs text-muted">목표 내용<input value={data[goal.key]} onChange={e => update(goal.key, e.target.value)} placeholder={goal.placeholder} maxLength={500} className={`${inputClass} mt-1`} /></label><div className="mt-3 grid gap-3 sm:grid-cols-3"><label className="text-xs text-muted">비교할 지표<select value={data[goal.metric] ?? goal.options[0].value} onChange={e => update(goal.metric, e.target.value)} className={`${inputClass} mt-1`}>{goal.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label><label className="text-xs text-muted">목표 수치<input type="number" min="1" max="999999999" step="1" value={data[goal.target] ?? ""} onChange={e => update(goal.target, e.target.value)} placeholder="선택 입력" className={`${inputClass} mt-1`} /></label><label className="text-xs text-muted">목표 설정일<input type="date" value={data[goal.started] ?? ""} onChange={e => update(goal.started, e.target.value)} className={`${inputClass} mt-1`} /></label></div></fieldset>)}<p className="text-xs text-muted">설정일을 비워두면 목표를 저장한 날짜가 입력됩니다. 목표 내용이나 지표·수치를 바꾸면 설정일이 새로 기록됩니다.</p><div className="grid gap-3 sm:grid-cols-2"><label className="text-sm"><span className="text-xs text-muted">이번에 시도할 것</span><textarea disabled={!ready || saving} rows={3} value={data.experiment} onChange={e => update("experiment", e.target.value)} placeholder="예: 첫 문장을 질문형으로 바꿔 보기" className={`${inputClass} mt-1`} /></label><label className="text-sm"><span className="text-xs text-muted">확인한 결과와 다음에 바꿀 점</span><textarea disabled={!ready || saving} rows={3} value={data.observation} onChange={e => update("observation", e.target.value)} placeholder="같은 게시 후 시점의 반응을 비교해 기록" className={`${inputClass} mt-1`} /></label></div>{legacy && <div className="rounded-lg border border-line p-3 text-sm"><p>이 브라우저에 이전에 작성한 기록이 있습니다. 가져온 내용을 확인하고 저장해 주세요.</p><button type="button" onClick={() => { setData(current => ({ ...current, ...legacy, mondayPlan: current.mondayPlan, wednesdayPlan: current.wednesdayPlan, dailyPlan: current.dailyPlan, publishingPlans: current.publishingPlans })); setLegacy(null); }} className="mt-2 underline">이전 브라우저 기록 가져오기</button></div>}<div className="flex flex-wrap gap-2"><button type="button" disabled={!ready || saving} onClick={save} className="rounded-lg bg-jade-deep px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? "저장 중…" : "목표와 실험 저장"}</button>{revision > 0 && <button type="button" disabled={saving} onClick={() => { setData(saved); setError(""); setEditing(false); }} className="rounded-lg border border-line px-4 py-2 text-sm">취소</button>}</div></div>}
      {message && <p role="status" className="mt-2 text-xs text-jade-ink">{message}</p>}{error && <p role="alert" className="mt-2 text-xs text-clay-ink">{error}</p>}
    </Card>
  </div>;
}
