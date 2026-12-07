"use client";

import { useEffect, useRef, useState } from "react";
import { LuPause, LuPlay, LuVolume2 } from "react-icons/lu";

export function ListenButton({ slug, version, en = false }: { slug: string; version: string | null | undefined; en?: boolean }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "paused">("idle");
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => () => { const a = audio.current; if (a) { a.pause(); URL.revokeObjectURL(a.src); } }, []);
  if (!version) return null;

  const ensure = async () => {
    if (audio.current) return audio.current;
    const res = await fetch(`/api/case-audio/${encodeURIComponent(slug)}?v=${version}`);
    if (!res.ok) throw new Error(String(res.status));
    const a = new Audio(URL.createObjectURL(await res.blob()));
    a.addEventListener("playing", () => setState("playing"));
    a.addEventListener("pause", () => setState((s) => (s === "idle" ? s : "paused")));
    a.addEventListener("waiting", () => setState("loading"));
    a.addEventListener("ended", () => { setState("idle"); setProgress(0); });
    a.addEventListener("timeupdate", () => setProgress(Number.isFinite(a.duration) && a.duration > 0 ? a.currentTime / a.duration : 0));
    a.addEventListener("error", () => { setFailed(true); setState("idle"); });
    audio.current = a;
    return a;
  };

  const toggle = () => {
    const a = audio.current;
    if (state === "playing" || state === "loading") { a?.pause(); return; }
    setFailed(false);
    setState("loading");
    void ensure().then((a) => a.play()).catch(() => { setFailed(true); setState("idle"); });
  };

  const active = state !== "idle";
  const label = state === "loading" ? (en ? "Loading…" : "불러오는 중…") : state === "playing" ? (en ? "Pause" : "잠시 멈춤") : state === "paused" ? (en ? "Resume" : "이어 듣기") : (en ? "Listen" : "소리로 듣기");
  const Icon = state === "playing" || state === "loading" ? LuPause : state === "paused" ? LuPlay : LuVolume2;
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={state === "playing"}
        aria-label={en ? `Listen to this case: ${label}` : `사건 소리로 듣기: ${label}`}
        className={`relative inline-flex min-h-11 items-center justify-center gap-1.5 overflow-hidden rounded-full px-4 text-sm font-semibold transition-colors ${active ? "bg-foreground text-background" : "border border-line bg-surface text-foreground hover:border-foreground/40"}`}
      >
        <Icon aria-hidden className="size-4" />
        {label}
        {active && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-background/25"><span className="block h-full bg-background/80 transition-[width] duration-500" style={{ width: `${Math.round(progress * 100)}%` }} /></span>}
      </button>
      {failed && <span role="status" className="text-xs text-muted">{en ? "Couldn't play the audio." : "소리를 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요."}</span>}
    </div>
  );
}
