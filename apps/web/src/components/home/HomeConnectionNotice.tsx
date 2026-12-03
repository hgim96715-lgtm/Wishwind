"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useLang } from "@/components/home/HomeLangContext";

export function HomeFailureReporter({ id, failed }: { id: string; failed: boolean }) {
  const { setFailure } = useLang();
  useEffect(() => { setFailure(id, failed); return () => setFailure(id, false); }, [id, failed, setFailure]);
  return null;
}

export function HomeConnectionNotice() {
  const { lang, failures } = useLang();
  const [offline, setOffline] = useState(false);
  const [reconnected, setReconnected] = useState(false);
  useEffect(() => {
    const initial = setTimeout(() => setOffline(!navigator.onLine), 0);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onOffline = () => { clearTimeout(timer); setReconnected(false); setOffline(true); };
    const onOnline = () => { setOffline(false); setReconnected(true); timer = setTimeout(() => setReconnected(false), 4000); };
    window.addEventListener("offline", onOffline); window.addEventListener("online", onOnline);
    return () => { clearTimeout(initial); clearTimeout(timer); window.removeEventListener("offline", onOffline); window.removeEventListener("online", onOnline); };
  }, []);
  if (!offline && failures.length === 0 && !reconnected) return null;
  const title = offline ? (lang === "en" ? "Check your internet connection" : "인터넷 연결을 확인해 주세요") : failures.length ? (lang === "en" ? "Some stories could not be loaded" : "일부 내용을 불러오지 못했어요") : (lang === "en" ? "You’re back online" : "다시 연결되었어요");
  const description = offline ? (lang === "en" ? "Reconnect and try again." : "연결한 뒤 다시 확인해 주세요.") : failures.length ? (lang === "en" ? "Please try again in a moment." : "잠시 후 다시 시도해 주세요.") : "";
  return <div role="status" aria-live="polite" className="mb-6 flex items-center gap-3 rounded-xl border border-jade/30 bg-surface px-4 py-3">
    <Image src="/images/rooms/error-character-v2.webp" alt="" width={44} height={44} className="size-11 shrink-0 object-contain" />
    <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{title}</p>{description && <p className="mt-1 text-xs leading-5 text-muted">{description}</p>}</div>
    {!offline && failures.length > 0 && <button type="button" onClick={() => window.location.reload()} className="shrink-0 rounded-lg border border-line px-3 py-2 text-xs font-medium text-jade-ink">{lang === "en" ? "Try again" : "다시 시도"}</button>}
  </div>;
}
