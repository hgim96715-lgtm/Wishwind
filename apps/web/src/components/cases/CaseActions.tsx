"use client";

import { useEffect, useState } from "react";
import { LuDownload, LuHeart, LuShare2 } from "react-icons/lu";
import { fileUrl, recordFileEvent } from "@/lib/files/client";

const remKey = (slug: string) => {
  const viewer =
    typeof document === "undefined"
      ? undefined
      : document.cookie.match(/(?:^|; )dev_viewing_as_other=([^;]+)/)?.[1];
  return `wishwind:remember:${slug}${viewer ? `:${viewer}` : ""}`;
};

/**
 * 사건 파일 헤더 아래 고정 액션 바.
 * 함께 기억하기 / 링크 공유 / 전단지 저장 세 버튼을 항상 탭 위에 보여 줍니다.
 */
export function CaseActions({
  slug,
  title,
  flyer = true,
}: {
  slug: string;
  title: string;
  flyer?: boolean;
}) {
  const [remembered, setRemembered] = useState(false);
  const [remCount, setRemCount] = useState<number | null>(null);
  const [remBusy, setRemBusy] = useState(false);
  const [flyerBusy, setFlyerBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const remUrl = `/api/files/case/${encodeURIComponent(slug)}/remember`;

  useEffect(() => {
    try {
      setRemembered(localStorage.getItem(remKey(slug)) === "1");
    } catch {}
    const ctrl = new AbortController();
    fetch(remUrl, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { count?: number } | null) => {
        if (typeof d?.count === "number") setRemCount(d.count);
      })
      .catch(() => null);
    return () => ctrl.abort();
  }, [slug, remUrl]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const pressRemember = async () => {
    if (remBusy) return;
    setRemBusy(true);
    const next = !remembered;
    setRemembered(next);
    setRemCount((c) => Math.max(0, (c ?? 0) + (next ? 1 : -1)));
    try {
      if (next) localStorage.setItem(remKey(slug), "1");
      else localStorage.removeItem(remKey(slug));
    } catch {}
    try {
      const res = await fetch(remUrl, { method: next ? "POST" : "DELETE" });
      const d = (await res.json().catch(() => null)) as { count?: number } | null;
      if (typeof d?.count === "number") setRemCount(d.count);
    } catch {}
    setRemBusy(false);
  };

  const shareLink = async () => {
    const url = fileUrl("case", slug);
    void recordFileEvent("case", slug, "SHARE", "link");
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {}
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setToast("링크를 복사했습니다. 원하는 곳에 붙여 넣어 주세요.");
    } catch {
      setToast("링크를 복사하지 못했습니다.");
    }
  };

  const saveFlyer = async () => {
    setFlyerBusy(true);
    try {
      const res = await fetch(`/api/flyer/case/${encodeURIComponent(slug)}`);
      if (!res.ok) throw new Error("flyer-failed");
      const blob = await res.blob();
      const file = new File([blob], `${title.slice(0, 40)}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title });
        } catch {}
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        setToast("전단지를 저장했습니다. 스토리에 올려 함께 알려 주세요 📢");
      }
      void recordFileEvent("case", slug, "SHARE", "flyer");
    } catch {
      setToast("전단지를 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
    }
    setFlyerBusy(false);
  };

  return (
    <div className="mb-5 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {/* 함께 기억하기 */}
        <button
          type="button"
          onClick={pressRemember}
          disabled={remBusy}
          aria-pressed={remembered}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all disabled:opacity-70 ${
            remembered
              ? "bg-brand text-white shadow-sm"
              : "border border-line bg-surface hover:border-brand/50 hover:bg-brand/8 hover:text-brand-fg"
          }`}
        >
          <LuHeart
            aria-hidden
            className={`size-4 transition-transform ${remembered ? "fill-current scale-110" : ""}`}
          />
          {remembered ? "함께 기억하고 있습니다" : "함께 기억하기"}
          {remCount !== null && (
            <span
              className={`font-mono text-xs tabular-nums ${remembered ? "opacity-75" : "text-subtle"}`}
            >
              {remCount.toLocaleString("ko-KR")}
            </span>
          )}
        </button>

        {/* 링크 공유 */}
        <button
          type="button"
          onClick={shareLink}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm transition-colors hover:bg-[#f3e6d2] hover:border-foreground/30"
        >
          <LuShare2 aria-hidden className="size-4" />
          링크 공유
        </button>

        {/* 전단지 저장 */}
        {flyer && (
          <button
            type="button"
            onClick={saveFlyer}
            disabled={flyerBusy}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm transition-colors hover:bg-[#f3e6d2] hover:border-foreground/30 disabled:opacity-60"
          >
            <LuDownload aria-hidden className="size-4" />
            {flyerBusy ? "만드는 중…" : "전단지 저장"}
          </button>
        )}
      </div>

      {toast && (
        <p className="text-xs text-[#6b5a46]" role="status" aria-live="polite">
          {toast}
        </p>
      )}
    </div>
  );
}
