"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { LuDownload, LuShare, LuX } from "react-icons/lu";
import { useLocale } from "@/i18n/client";

export interface FlyerFile {
  url: string;
  file: File;
}

/**
 * 만든 전단지를 먼저 화면에 보여 주는 창.
 * 예전에는 만들자마자 공유 창/내려받기를 바로 불렀는데, 아이폰은 이미지를 만드는 몇 초 사이에 '누른 동작'이 만료돼
 * 공유 창이 조용히 실패하고, 앱 안 브라우저(인스타·카카오)는 내려받기를 무시해서 아무 일도 안 일어나는 것처럼 보였음.
 * → 이미지를 보여 주고, 공유는 이 창에서 다시 누를 때 실행 (길게 눌러 사진에 저장도 가능)
 */
export function FlyerPreview({ flyer, onClose, onShared }: { flyer: FlyerFile; onClose: () => void; onShared?: () => void }) {
  const en = useLocale() === "en";
  const closeRef = useRef<HTMLButtonElement>(null);
  const canShare = typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [flyer.file] });

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const share = async () => {
    try {
      await navigator.share({ files: [flyer.file], title: flyer.file.name.replace(/\.png$/, "") });
      onShared?.();
    } catch {
      // 공유 창을 닫은 경우: 그대로 둠
    }
  };

  const download = () => {
    const a = document.createElement("a");
    a.href = flyer.url;
    a.download = flyer.file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    onShared?.();
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={en ? "Flyer" : "전단지"} onClick={onClose}>
      <div className="relative flex max-h-full w-full max-w-sm flex-col overflow-hidden rounded-3xl bg-background shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <p className="font-display text-lg font-extrabold">{en ? "Your flyer is ready" : "전단지가 준비됐어요"}</p>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={en ? "Close" : "닫기"} className="-mr-2 inline-flex size-10 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground">
            <LuX aria-hidden className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={flyer.url} alt={flyer.file.name.replace(/\.png$/, "")} className="mx-auto max-h-[58dvh] w-auto rounded-xl shadow-[0_14px_30px_-14px_rgb(0_0_0/0.5)]" />
          <p className="mt-3 text-center text-xs leading-5 text-muted">
            {en ? "On a phone, you can also press and hold the image to save it to Photos." : "휴대폰에서는 이미지를 길게 눌러 사진에 저장할 수도 있어요."}
          </p>
        </div>
        <div className="flex gap-2 p-5">
          {canShare && (
            <button type="button" onClick={() => void share()} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background">
              <LuShare aria-hidden className="size-4" />
              {en ? "Share or save" : "공유·저장하기"}
            </button>
          )}
          <button type="button" onClick={download} className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold ${canShare ? "border border-line" : "flex-1 bg-foreground text-background"}`}>
            <LuDownload aria-hidden className="size-4" />
            {en ? "Download" : "내려받기"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
