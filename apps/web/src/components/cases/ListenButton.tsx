"use client";

import { useEffect, useRef, useState } from "react";
import { LuPause, LuPlay, LuSquare, LuVolume2 } from "react-icons/lu";

/**
 * 사건 소리로 듣기. 미리 AI 음성(Google Chirp 3: HD)으로 만들어 둔 MP3를 재생함.
 * 아직 음성을 만들지 않은 사건은 버튼을 보이지 않음 (기기 기본 음성은 기계음이라 쓰지 않음)
 */
export function ListenButton({ slug, version, en = false }: { slug: string; version: string | null | undefined; en?: boolean }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "paused">("idle");
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => () => { audio.current?.pause(); }, []);
  if (!version) return null;

  const ensure = () => {
    if (audio.current) return audio.current;
    const a = new Audio(`/api/case-audio/${encodeURIComponent(slug)}?v=${version}`);
    a.preload = "auto";
    a.addEventListener("playing", () => setState("playing"));
    a.addEventListener("pause", () => setState((s) => (s === "idle" ? s : "paused")));
    a.addEventListener("waiting", () => setState("loading"));
    a.addEventListener("ended", () => { setState("idle"); setProgress(0); });
    a.addEventListener("timeupdate", () => setProgress(a.duration ? a.currentTime / a.duration : 0));
    a.addEventListener("error", () => { setFailed(true); setState("idle"); });
    audio.current = a;
    return a;
  };

  const play = () => {
    setFailed(false);
    setState("loading");
    void ensure().play().catch(() => { setFailed(true); setState("idle"); });
  };
  const pause = () => audio.current?.pause();
  const stop = () => {
    const a = audio.current;
    if (!a) return;
    setState("idle");
    a.pause();
    a.currentTime = 0;
    setProgress(0);
  };

  const base = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors";
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={en ? "Listen to this case" : "사건 소리로 듣기"}>
      {(state === "idle" || state === "paused") && (
        <button type="button" onClick={play} className={`${base} ${state === "paused" ? "bg-foreground text-background" : "border border-line bg-surface text-foreground hover:border-foreground/40"}`}>
          {state === "paused" ? <LuPlay aria-hidden className="size-4" /> : <LuVolume2 aria-hidden className="size-4" />}
          {state === "paused" ? (en ? "Resume" : "이어 듣기") : (en ? "Listen" : "소리로 듣기")}
        </button>
      )}
      {(state === "playing" || state === "loading") && (
        <button type="button" onClick={pause} className={`${base} bg-foreground text-background`}>
          <LuPause aria-hidden className="size-4" />{state === "loading" ? (en ? "Loading…" : "불러오는 중…") : (en ? "Pause" : "잠시 멈춤")}
        </button>
      )}
      {state !== "idle" && (
        <button type="button" onClick={stop} className={`${base} border border-line bg-surface text-muted hover:text-foreground`}>
          <LuSquare aria-hidden className="size-3.5" />{en ? "Stop" : "그만 듣기"}
        </button>
      )}
      {state !== "idle" && (
        <span aria-hidden className="h-1.5 w-24 overflow-hidden rounded-full bg-line">
          <span className="block h-full rounded-full bg-jade-ink transition-[width] duration-500" style={{ width: `${Math.round(progress * 100)}%` }} />
        </span>
      )}
      {failed && <span role="status" className="text-xs text-muted">{en ? "Couldn't play the audio." : "소리를 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요."}</span>}
    </div>
  );
}
