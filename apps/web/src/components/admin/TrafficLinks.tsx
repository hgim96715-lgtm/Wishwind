"use client";

import { useState } from "react";

const links = [
  { label: "인스타그램", path: "/ig" },
  { label: "페이스북", path: "/fb" },
  { label: "스레드", path: "/threads" },
  { label: "X (구 트위터)", path: "/x" },
  { label: "유튜브", path: "/yt" },
];

const domains = ["https://wishwind.org"];

export function TrafficLinks() {
  const [status, setStatus] = useState("");
  async function copy(label: string, url: string) {
    try { await navigator.clipboard.writeText(url); setStatus(`${label} 링크를 복사했습니다.`); }
    catch { setStatus("복사하지 못했습니다. 주소를 직접 선택해 복사해 주세요."); }
  }
  return <div className="mt-4 rounded-lg bg-background/60 p-4 text-xs leading-6 text-muted"><p className="font-semibold text-foreground">채널별 유입 확인 링크</p><p>각 채널에 해당 링크를 사용하면 출처가 전달되지 않아도 링크의 표시를 기준으로 구분합니다.</p><div className="mt-3 space-y-3">{links.map(({ label, path }) => <div key={label} className="rounded-lg border border-line p-3"><strong className="text-foreground">{label}</strong>{domains.map((domain) => { const url = `${domain}${path}`; return <div key={domain} className="mt-2 flex flex-wrap items-center justify-between gap-2"><code className="min-w-0 select-all break-all font-mono text-foreground">{url}</code><button type="button" onClick={() => copy(`${label} ${domain}`, url)} className="rounded-md border border-line px-3 py-1 font-semibold text-foreground hover:bg-line/50" aria-label={`${label} ${domain} 링크 복사`}>복사</button></div>; })}</div>)}</div><p className="mt-3">출처가 전달되지 않거나 태그가 없었던 방문은 구분할 수 없습니다.</p><p className="mt-1 text-jade-ink" role="status">{status}</p></div>;
}
