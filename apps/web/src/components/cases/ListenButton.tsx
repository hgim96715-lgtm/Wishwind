"use client";

import { useEffect, useRef, useState } from "react";
import { LuPause, LuPlay, LuSquare, LuVolume2 } from "react-icons/lu";

/** 긴 글은 한 번에 읽히지 않는 브라우저(특히 아이폰)가 있어 문장 단위로 나눠 차례로 읽음 */
function chunks(text: string) {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?。]|[다요음함]\.)\s+/)
    .reduce<string[]>((out, s) => {
      const last = out[out.length - 1];
      if (last && last.length + s.length < 160) out[out.length - 1] = `${last} ${s}`;
      else if (s.trim()) out.push(s.trim());
      return out;
    }, []);
}

/**
 * 사건 파일 소리로 듣기. 브라우저에 들어 있는 음성(Web Speech API)을 써서 비용 없음.
 * 기기마다 목소리가 다르며, 음성 기능이 없는 브라우저에서는 버튼을 숨김
 */
export function ListenButton({ text, lang }: { text: string; lang: "ko" | "en" }) {
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState<"idle" | "playing" | "paused">("idle");
  const queue = useRef<string[]>([]);
  const en = lang === "en";

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); };
  }, []);

  const voice = () => {
    const want = en ? "en" : "ko";
    const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(want));
    return voices.find((v) => /Yuna|Siri|Google|Natural|Premium|Enhanced/i.test(v.name)) ?? voices[0];
  };

  const speakNext = () => {
    const sentence = queue.current.shift();
    if (!sentence) { setState("idle"); return; }
    const u = new SpeechSynthesisUtterance(sentence);
    u.lang = en ? "en-US" : "ko-KR";
    const v = voice();
    if (v) u.voice = v;
    u.rate = en ? 0.95 : 1;
    u.onend = () => speakNext();
    u.onerror = (e) => { if (e.error !== "interrupted" && e.error !== "canceled") setState("idle"); };
    window.speechSynthesis.speak(u);
  };

  const start = () => {
    window.speechSynthesis.cancel();
    queue.current = chunks(text);
    setState("playing");
    speakNext();
  };
  const pause = () => { window.speechSynthesis.pause(); setState("paused"); };
  const resume = () => { window.speechSynthesis.resume(); setState("playing"); };
  const stop = () => { queue.current = []; window.speechSynthesis.cancel(); setState("idle"); };

  if (!supported || !text.trim()) return null;
  const base = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors";
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={en ? "Listen to this case" : "사건 소리로 듣기"}>
      {state === "idle" && (
        <button type="button" onClick={start} className={`${base} border border-line bg-surface text-foreground hover:border-foreground/40`}>
          <LuVolume2 aria-hidden className="size-4" />{en ? "Listen" : "소리로 듣기"}
        </button>
      )}
      {state === "playing" && (
        <button type="button" onClick={pause} className={`${base} bg-foreground text-background`}>
          <LuPause aria-hidden className="size-4" />{en ? "Pause" : "잠시 멈춤"}
        </button>
      )}
      {state === "paused" && (
        <button type="button" onClick={resume} className={`${base} bg-foreground text-background`}>
          <LuPlay aria-hidden className="size-4" />{en ? "Resume" : "이어 듣기"}
        </button>
      )}
      {state !== "idle" && (
        <button type="button" onClick={stop} className={`${base} border border-line bg-surface text-muted hover:text-foreground`}>
          <LuSquare aria-hidden className="size-3.5" />{en ? "Stop" : "그만 듣기"}
        </button>
      )}
      {state === "playing" && <span className="text-xs text-muted" aria-live="polite">{en ? "Reading aloud…" : "읽어 드리는 중…"}</span>}
    </div>
  );
}
