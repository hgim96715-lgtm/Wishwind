"use client";

import { copyText } from "@/lib/share/copy";
import { FlyerPreview, type FlyerFile } from "@/components/common/FlyerPreview";

import { useEffect, useState } from "react";
import { LuDownload, LuHeart, LuShare2 } from "react-icons/lu";
import { fileUrl, recordFileEvent } from "@/lib/files/client";
import { useLocale } from "@/i18n/client";

const TEXT = {
  ko: {
    copied: "링크를 복사했습니다. 원하는 곳에 붙여 넣어 주세요.",
    copyFailed: "링크를 복사하지 못했습니다.",
    flyerFailed: "전단지를 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
    remembered: "함께 기억하고 있습니다",
    remember: "함께 기억하기",
    share: "링크 공유",
    making: "만드는 중…",
    flyer: "전단지 저장",
  },
  en: {
    copied: "Link copied. Paste it wherever you like.",
    copyFailed: "Couldn't copy the link.",
    flyerFailed: "Couldn't make the flyer. Please try again in a moment.",
    remembered: "Remembering",
    remember: "Remember",
    share: "Share link",
    making: "Making…",
    flyer: "Save flyer",
  },
};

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
  const locale = useLocale();
  const tx = TEXT[locale === "en" ? "en" : "ko"];
  const [remembered, setRemembered] = useState(false);
  const [remCount, setRemCount] = useState<number | null>(null);
  const [remBusy, setRemBusy] = useState(false);
  const [flyerBusy, setFlyerBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [flyerFile, setFlyerFile] = useState<FlyerFile | null>(null);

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
    if (await copyText(url)) {
      setToast(tx.copied);
    } else {
      setToast(tx.copyFailed);
    }
  };

  const saveFlyer = async () => {
    setFlyerBusy(true);
    try {
      const res = await fetch(`/api/flyer/case/${encodeURIComponent(slug)}`);
      if (!res.ok) throw new Error("flyer-failed");
      const blob = await res.blob();
      const file = new File([blob], `${title.slice(0, 40)}.png`, { type: "image/png" });
      // 바로 공유·내려받기를 부르지 않고 먼저 보여 줌 (아이폰·앱 안 브라우저에서 조용히 실패하던 문제)
      setFlyerFile({ url: URL.createObjectURL(blob), file });
    } catch {
      setToast(tx.flyerFailed);
    }
    setFlyerBusy(false);
  };

  return (
    <div className="mb-5 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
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
          {remembered ? tx.remembered : tx.remember}
          {remCount !== null && (
            <span
              className={`font-mono text-xs tabular-nums ${remembered ? "opacity-75" : "text-subtle"}`}
            >
              {remCount.toLocaleString(locale === "en" ? "en-US" : "ko-KR")}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={shareLink}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm transition-colors hover:border-brand/50 hover:bg-brand/8 hover:text-brand-fg"
        >
          <LuShare2 aria-hidden className="size-4" />
          {tx.share}
        </button>
        {flyer && (
          <button
            type="button"
            onClick={saveFlyer}
            disabled={flyerBusy}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm transition-colors hover:border-brand/50 hover:bg-brand/8 hover:text-brand-fg disabled:opacity-60"
          >
            <LuDownload aria-hidden className="size-4" />
            {flyerBusy ? tx.making : tx.flyer}
          </button>
        )}
      </div>

      {toast && (
        <p className="text-xs text-[#6b5a46]" role="status" aria-live="polite">
          {toast}
        </p>
      )}
      {flyerFile && (
        <FlyerPreview
          flyer={flyerFile}
          onClose={() => { URL.revokeObjectURL(flyerFile.url); setFlyerFile(null); }}
          onShared={() => void recordFileEvent("case", slug, "SHARE", "flyer")}
        />
      )}
    </div>
  );
}
