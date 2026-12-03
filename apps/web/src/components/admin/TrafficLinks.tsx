"use client";

import { useState } from "react";

const links = [
  { label: "인스타그램", url: "https://wishwind.vercel.app/ig" },
  { label: "페이스북", url: "https://wishwind.vercel.app/?utm_source=facebook" },
  { label: "유튜브 쇼츠", url: "https://wishwind.vercel.app/?utm_source=youtube_shorts" },
];

export function TrafficLinks() {
  const [status, setStatus] = useState("");
  async function copy(label: string, url: string) {
    try { await navigator.clipboard.writeText(url); setStatus(`${label} 링크를 복사했습니다.`); }
    catch { setStatus("복사하지 못했습니다. 주소를 직접 선택해 복사해 주세요."); }
  }
  return <div className="mt-4 rounded-lg bg-background/60 p-4 text-xs leading-6 text-muted"><p className="font-semibold text-foreground">채널별 유입 확인 링크</p><p>각 채널에 해당 링크를 사용하면 출처가 전달되지 않아도 링크의 표시를 기준으로 구분합니다.</p><div className="mt-3 space-y-3">{links.map(({ label, url }) => <div key={label} className="rounded-lg border border-line p-3"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-foreground">{label}</strong><button type="button" onClick={() => copy(label, url)} className="rounded-md border border-line px-3 py-1 font-semibold text-foreground hover:bg-line/50" aria-label={`${label} 링크 복사`}>복사</button></div><code className="mt-1 block select-all break-all font-mono text-foreground">{url}</code></div>)}</div><p className="mt-3">일반 유튜브 도메인만 확인되면 쇼츠인지 알 수 없습니다. 출처가 전달되지 않거나 태그가 없었던 방문은 구분할 수 없습니다.</p><p className="mt-1 text-jade-ink" role="status">{status}</p></div>;
}
