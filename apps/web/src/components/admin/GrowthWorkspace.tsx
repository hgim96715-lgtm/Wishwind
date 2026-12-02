"use client";

import { useEffect, useState } from "react";
import { Card, inputClass } from "@/components/admin/ui";

const KEY = "wishwind-operations-workspace-v1";
type Workspace = { instagramGoal: string; youtubeGoal: string; siteGoal: string; experiment: string; observation: string };
const EMPTY: Workspace = { instagramGoal: "", youtubeGoal: "", siteGoal: "", experiment: "", observation: "" };

export function GrowthWorkspace() {
  const [data, setData] = useState<Workspace>(EMPTY);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) setData({ ...EMPTY, ...JSON.parse(raw) });
      } catch { setError(true); }
      setReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  function update(key: keyof Workspace, value: string) {
    const next = { ...data, [key]: value };
    setData(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); setError(false); }
    catch { setError(true); }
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
      <p className="mt-1 text-xs leading-5 text-muted">직접 정한 목표와 실험을 기록합니다. 자동 저장은 이 브라우저에만 적용되며 다른 기기와 공유되지 않습니다. 브라우저 데이터를 지우면 기록도 사라질 수 있습니다.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {([["instagramGoal", "인스타그램 목표", "예: 릴스 한 편 1,000회"], ["youtubeGoal", "유튜브 목표", "예: 첫 구독자 10명"], ["siteGoal", "홈페이지 목표", "예: 사건 기록 방문 늘리기"]] as const).map(([key, label, placeholder]) => <label key={key} className="text-sm"><span className="text-xs text-muted">{label}</span><input disabled={!ready} value={data[key]} onChange={e => update(key, e.target.value)} placeholder={placeholder} className={`${inputClass} mt-1`} /></label>)}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm"><span className="text-xs text-muted">이번에 시도할 것</span><textarea disabled={!ready} rows={3} value={data.experiment} onChange={e => update("experiment", e.target.value)} placeholder="예: 첫 문장을 질문형으로 바꿔 보기" className={`${inputClass} mt-1`} /></label>
        <label className="text-sm"><span className="text-xs text-muted">확인한 결과와 다음에 바꿀 점</span><textarea disabled={!ready} rows={3} value={data.observation} onChange={e => update("observation", e.target.value)} placeholder="같은 게시 후 시점의 반응을 비교해 기록" className={`${inputClass} mt-1`} /></label>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-clay-ink">브라우저 저장 공간에 접근하지 못했습니다. 기록이 저장되지 않을 수 있습니다.</p>}
    </Card>
  </div>;
}
