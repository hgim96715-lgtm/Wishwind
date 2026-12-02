"use client";

import { useEffect, useState } from "react";
import { Card, inputClass } from "@/components/admin/ui";
import { loadWorkspace, saveWorkspace, type Workspace } from "@/app/admin/growth-workspace-actions";

const KEY = "wishwind-operations-workspace-v1";
const EMPTY: Workspace = { instagramGoal: "", youtubeGoal: "", siteGoal: "", experiment: "", observation: "" };

export function GrowthWorkspace() {
  const [data, setData] = useState<Workspace>(EMPTY);
  const [legacy, setLegacy] = useState<Workspace | null>(null);
  const [revision, setRevision] = useState(0);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      let local: Workspace | null = null;
      try { const raw = localStorage.getItem(KEY); if (raw) { const parsed = JSON.parse(raw); local = Object.fromEntries(Object.keys(EMPTY).map(k => [k, typeof parsed[k] === "string" ? parsed[k] : ""])) as Workspace; if (!Object.values(local).some(Boolean)) local = null; } } catch { /* 기존 기록을 읽지 못해도 서버 기록은 불러옴 */ }
      try {
        const result = await loadWorkspace();
        if (cancelled) return;
        if (!result.record) { setError(result.error ?? "기록을 불러오지 못했습니다."); return; }
        setData(result.record.data ?? EMPTY); setRevision(result.record.revision); setLegacy(local); setReady(true);
      } catch { if (!cancelled) setError("기록을 불러오지 못했습니다. 새로고침해 다시 시도해 주세요."); }
    })();
    return () => { cancelled = true; };
  }, []);
  function update(key: keyof Workspace, value: string) { setData(current => ({ ...current, [key]: value })); setMessage(""); }
  async function save() {
    setSaving(true); setError(""); setMessage("");
    try { const result = await saveWorkspace(data, revision); if (!result.record) { setError(result.error ?? "저장하지 못했습니다."); return; } setRevision(result.record.revision); setMessage("저장했습니다. 다른 기기에서도 확인할 수 있습니다."); }
    catch { setError("저장하지 못했습니다. 입력한 내용은 이 화면에 남아 있습니다."); }
    finally { setSaving(false); }
  }
  return <div className="space-y-4">
    <Card className="border-jade-ink/30 bg-jade/5">
      <p className="text-xs font-semibold text-jade-ink">WISHWIND · 운영의 방향</p>
      <h2 className="mt-2 text-lg font-semibold">사건을 기록하고, 기다리는 사람들을 함께 기억합니다</h2>
      <p className="mt-2 text-sm leading-6 text-muted">출처와 사실관계를 확인해 인스타그램과 유튜브에서 이야기를 전하고, 사이트에서 더 자세한 기록을 만날 수 있도록 합니다.</p>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm"><span>인스타그램 시작 <strong>2026. 11. 24.</strong></span><span>유튜브 시작 <strong>2026. 11. 30.</strong></span></div>
    </Card>
    <Card>
      <h2 className="font-semibold">지금의 목표와 실험</h2>
      <p className="mt-1 text-xs leading-5 text-muted">직접 정한 목표와 실험을 기록하고 저장하면 다른 기기에서도 확인할 수 있습니다.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {([["instagramGoal", "인스타그램 목표", "예: 릴스 한 편 1,000회"], ["youtubeGoal", "유튜브 목표", "예: 첫 구독자 10명"], ["siteGoal", "홈페이지 목표", "예: 사건 기록 방문 늘리기"]] as const).map(([key, label, placeholder]) => <label key={key} className="text-sm"><span className="text-xs text-muted">{label}</span><input disabled={!ready || saving} value={data[key]} onChange={e => update(key, e.target.value)} placeholder={placeholder} className={`${inputClass} mt-1`} /></label>)}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm"><span className="text-xs text-muted">이번에 시도할 것</span><textarea disabled={!ready} rows={3} value={data.experiment} onChange={e => update("experiment", e.target.value)} placeholder="예: 첫 문장을 질문형으로 바꿔 보기" className={`${inputClass} mt-1`} /></label>
        <label className="text-sm"><span className="text-xs text-muted">확인한 결과와 다음에 바꿀 점</span><textarea disabled={!ready} rows={3} value={data.observation} onChange={e => update("observation", e.target.value)} placeholder="같은 게시 후 시점의 반응을 비교해 기록" className={`${inputClass} mt-1`} /></label>
      </div>
      {legacy && <div className="mt-4 rounded-lg border border-line p-3 text-sm"><p>이 브라우저에 이전에 작성한 기록이 있습니다. 가져오면 현재 입력란에 표시되며 저장 버튼을 눌러야 서버에 반영됩니다.</p><button type="button" disabled={!ready || saving} onClick={() => { setData(legacy); setLegacy(null); setMessage("이전 기록을 불러왔습니다. 내용을 확인하고 저장해 주세요."); }} className="mt-2 underline">이전 브라우저 기록 가져오기</button></div>}
      <div className="mt-4 flex items-center gap-3"><button type="button" disabled={!ready || saving} onClick={save} className="rounded-lg bg-jade-deep px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? "저장 중…" : "목표와 실험 저장"}</button>{message && <p role="status" className="text-xs text-jade-ink">{message}</p>}</div>
      {error && <p role="alert" className="mt-2 text-xs text-clay-ink">{error}</p>}
    </Card>
  </div>;
}
