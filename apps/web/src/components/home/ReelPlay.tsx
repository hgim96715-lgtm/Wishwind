"use client";

import Link from "@/i18n/Link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FaInstagram } from "react-icons/fa";
import { LuArrowUpRight, LuX } from "react-icons/lu";
import { INSTAGRAM_URL } from "@/lib/site";

export interface ReelPlayable {
  slug: string;
  title: string;
  reelVideoUrl?: string | null;
  reelPosterUrl?: string | null;
  reelPermalink?: string | null;
}

const PLAY_POSITION = {
  // 사진 카드: 그림 가운데쯤
  photo: "left-1/2 top-[36%] -translate-x-1/2 -translate-y-1/2",
  // 줄 친 종이 카드도 같은 자리 (제목은 아래쪽에 있음)
  paper: "left-1/2 top-[36%] -translate-x-1/2 -translate-y-1/2",
} as const;

const PLAY_CLASS =
  "reel-play absolute z-[2] inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0e201e]/75 px-3.5 text-[0.8125rem] font-bold text-[#f6eed9] shadow-[0_6px_18px_rgb(0_0_0/0.35)] ring-1 ring-white/30 backdrop-blur-sm transition-transform duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:scale-105 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none";

/**
 * 영상 카드 위의 ▶. 카드(사건 기록으로 가는 링크) 위에 겹쳐 둠.
 * 릴스 영상 주소가 있으면 이 자리에서 바로 재생하고, 없으면 인스타그램의 그 릴스(또는 계정 릴스 목록)를 새 창으로 엶
 */
export function ReelPlayButton({ item, lang, variant = "photo" }: { item: ReelPlayable; lang: "ko" | "en"; variant?: keyof typeof PLAY_POSITION }) {
  const en = lang === "en";
  const [open, setOpen] = useState(false);
  const label = en ? `Play video: ${item.title}` : `영상 재생: ${item.title}`;
  if (!item.reelVideoUrl) {
    const href = item.reelPermalink ?? `${INSTAGRAM_URL}reels/`;
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={`${PLAY_CLASS} ${PLAY_POSITION[variant]}`} aria-label={`${label} (${en ? "opens Instagram in a new tab" : "인스타그램 새 창"})`}>
        <FaInstagram aria-hidden className="size-3.5" />
        <span aria-hidden>{en ? "Watch reel" : "릴스 보기"}</span>
        <LuArrowUpRight aria-hidden className="size-3.5 opacity-80" />
      </a>
    );
  }
  return (
    <>
      <button type="button" className={`${PLAY_CLASS} ${PLAY_POSITION[variant]}`} aria-label={label} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span aria-hidden className="text-[0.7rem]">▶</span>
        <span aria-hidden>{en ? "Play reel" : "릴스 재생"}</span>
      </button>
      {open && <ReelPlayer item={item} lang={lang} onClose={() => setOpen(false)} />}
    </>
  );
}

/** https://www.instagram.com/reel/ID/ → https://www.instagram.com/reel/ID/embed/ */
export function reelEmbedUrl(permalink: string) {
  const u = permalink.split("?")[0].replace(/\/?$/, "/");
  return `${u}embed/`;
}

export function ReelPlayer({ item, lang, onClose }: { item: ReelPlayable; lang: "ko" | "en"; onClose: () => void }) {
  const en = lang === "en";
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const [failed, setFailed] = useState(false);
  useEffect(() => { onCloseRef.current = onClose; });
  // 열릴 때 한 번만: 뒤 화면 스크롤 잠금, 닫기 버튼에 초점, Esc로 닫기. 닫히면 원래 자리로 초점을 돌려줌
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCloseRef.current(); };
    window.addEventListener("keydown", onKey);
    return () => { html.style.overflow = prev; window.removeEventListener("keydown", onKey); opener?.focus?.(); };
  }, []);
  const instagram = item.reelPermalink ?? INSTAGRAM_URL;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={en ? `Video: ${item.title}` : `영상: ${item.title}`} className="fixed inset-0 z-[80] flex items-center justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <button type="button" aria-label={en ? "Close video" : "영상 닫기"} tabIndex={-1} onClick={onClose} className="rp-backdrop absolute inset-0 cursor-default bg-[#050a14]/80 backdrop-blur-[4px]" />
      <div className="rp relative flex max-h-full w-[min(24rem,100%)] flex-col overflow-hidden rounded-2xl bg-[#0e201e] text-[#f6eed9] ring-1 ring-[#a7b8b2]/15 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)]">
        <div className="rp-head flex items-center gap-2 px-4 py-2.5">
          <p className="min-w-0 flex-1 truncate text-sm font-semibold">{item.title}</p>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={en ? "Close video" : "영상 닫기"} className="rp-close -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[#f6eed9]/80 hover:bg-white/10 hover:text-white">
            <LuX aria-hidden className="size-5" />
          </button>
        </div>
        <div className="relative aspect-[9/16] max-h-[70svh] w-full bg-black">
          {failed ? (
            <a href={instagram} target="_blank" rel="noopener noreferrer" className="absolute inset-0 grid place-items-center p-6 text-center text-sm font-semibold underline underline-offset-4">
              {en ? "This video can't play here. Watch it on Instagram." : "여기서 영상을 재생하지 못했어요. 인스타그램에서 볼 수 있어요."}
            </a>
          ) : !item.reelVideoUrl && item.reelPermalink ? (
            // 영상 파일 주소는 없고 릴스 주소만 있을 때: 인스타그램 공식 임베드로 이 자리에서 재생
            <iframe src={reelEmbedUrl(item.reelPermalink)} title={en ? `Instagram reel: ${item.title}` : `인스타그램 릴스: ${item.title}`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" className="absolute inset-0 h-full w-full border-0 bg-white" />
          ) : (
            <video src={item.reelVideoUrl ?? undefined} poster={item.reelPosterUrl ?? undefined} controls autoPlay playsInline preload="metadata" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-contain" />
          )}
        </div>
        <div className="rp-foot flex flex-wrap gap-2 px-4 py-3">
          <Link href={`/cases/${item.slug}`} onClick={onClose} className="rp-primary inline-flex min-h-10 items-center rounded-full bg-[#e8b48a] px-4 text-sm font-semibold text-[#0e201e]">
            {en ? "Explore the full record" : "사건 기록 펼쳐 보기"} <span aria-hidden className="ml-1">→</span>
          </Link>
          <a href={instagram} target="_blank" rel="noopener noreferrer" className="rp-ghost inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-[#f6eed9]/85 ring-1 ring-white/25 hover:bg-white/10">
            <FaInstagram aria-hidden /> {en ? "Instagram" : "인스타그램"}
          </a>
        </div>
      </div>
    </div>,
    document.body,
  );
}
