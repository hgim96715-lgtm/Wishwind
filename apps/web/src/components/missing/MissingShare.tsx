"use client";

import { useEffect, useId, useState } from "react";
import { LuCheck, LuCopy, LuImageDown, LuSend, LuShare2, LuX } from "react-icons/lu";
import { RiKakaoTalkFill } from "react-icons/ri";
import { fetchFileStats, fileUrl, recordFileEvent, type ShareChannel } from "@/lib/files/client";
import type { MissingSource } from "@/lib/missing/types";
import { kakaoShareEnabled, shareToKakao } from "@/lib/share/kakao";

export interface MissingShareTarget {
  id: string;
  name: string;
  source: MissingSource;
  missingDate: string | null;
  place: string | null;
  /** 공식 제보 창구 이름 (FBI 자료). 국내 자료는 182로 안내함 */
  tipLabel?: string;
}

const fmt = (n: number) => n.toLocaleString("ko-KR");

/**
 * 실종자 한 분의 정보를 나누는 버튼 + 펼침 패널.
 * "기억하기"보다 실제로 찾는 데 보탬이 되는 행동이 공유라서 카드의 첫 번째 버튼으로 둠.
 * - 숫자: 하루 1인 1회로 센 공유 수 (file_events)
 * - 국내(안전Dream) 자료는 사진 이용 조건 확인 전이라 스토리 전단을 만들지 않음 (미리보기 이미지는 사진 대신 182 안내)
 */
export function MissingShare({ person, tone = "garden", children }: { person: MissingShareTarget; tone?: "garden" | "site"; /** 공유하기 버튼과 같은 줄에 놓을 다른 버튼 */ children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [shares, setShares] = useState<number | null>(null);
  const [sharedNow, setSharedNow] = useState(false);
  const [busy, setBusy] = useState<ShareChannel | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [canNative, setCanNative] = useState(false);
  const panelId = useId();

  useEffect(() => {
    setCanNative(typeof navigator !== "undefined" && typeof navigator.share === "function");
    const ac = new AbortController();
    fetchFileStats("missing", person.id, ac.signal).then((s) => s && setShares(s.shares)).catch(() => null);
    return () => ac.abort();
  }, [person.id]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 3200);
    return () => clearTimeout(t);
  }, [message]);

  const domestic = person.source === "SAFE182";
  const title = `${person.name} 님을 찾습니다`;

  const done = (channel: ShareChannel, text: string) => {
    void recordFileEvent("missing", person.id, "SHARE", channel);
    // 하루에 한 번만 세므로 처음 나눴을 때만 화면 숫자를 올림
    if (!sharedNow) setShares((n) => (n === null ? n : n + 1));
    setSharedNow(true);
    setMessage(text);
  };

  const url = () => fileUrl("missing", person.id);

  const kakao = async () => {
    setBusy("kakao");
    try {
      await shareToKakao(url());
      done("kakao", "카카오톡으로 보냈습니다. 함께 찾아 주셔서 고맙습니다.");
    } catch {
      setMessage("카카오톡을 열지 못했습니다. 링크 복사로 보내 주세요.");
    } finally {
      setBusy(null);
    }
  };

  const native = async () => {
    try {
      await navigator.share({ title, url: url() });
      done("native", "보냈습니다. 함께 찾아 주셔서 고맙습니다.");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setMessage("공유하지 못했습니다. 링크 복사로 보내 주세요.");
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      done("link", "링크를 복사했습니다. 붙여 넣으면 이분의 정보 카드가 함께 보입니다.");
    } catch {
      setMessage("복사하지 못했습니다. 주소창의 링크를 직접 복사해 주세요.");
    }
  };

  const flyer = async () => {
    setBusy("flyer");
    try {
      const res = await fetch(`/api/flyer/missing/${encodeURIComponent(person.id)}`);
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const file = new File([blob], `${person.name.slice(0, 30)} 님을 찾습니다.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title });
          done("flyer", "전단을 보냈습니다. 스토리에 올려 함께 알려 주세요.");
        } catch {
          // 공유 창을 닫은 경우
        }
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        done("flyer", "전단 이미지를 저장했습니다. 스토리에 올려 함께 알려 주세요.");
      }
    } catch {
      setMessage("전단을 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
    } finally {
      setBusy(null);
    }
  };

  const garden = tone === "garden";
  const panel = garden ? "border-2 border-dashed border-[#cdb88a] bg-[#fbf1d9] text-[#5a3d22]" : "border border-line bg-surface text-foreground";
  const option = garden
    ? "border-2 border-[#e0cc9e] bg-[#fffaf0] text-[#5a3d22] hover:bg-[#f5e8cc]"
    : "border border-line bg-background text-foreground hover:border-foreground/30";
  const muted = garden ? "text-[#8a6f4e]" : "text-muted";
  const count = shares !== null && shares > 0 ? ` · ${fmt(shares)}` : "";

  // 정원 카드: 다른 정원 버튼과 같은 크기 / 브리핑 카드: 예전 '자세히 보기' 버튼과 같은 크기
  const trigger = garden ? (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={panelId}
      aria-label={shares ? `공유하기, 지금까지 ${fmt(shares)}명이 공유함` : "공유하기"}
      onClick={() => setOpen((v) => !v)}
      className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border-2 border-[#2f6f66] bg-[#3f8a7f] px-4 py-2 text-sm font-bold text-white shadow-[0_3px_0_#2f6f66] transition-colors hover:bg-[#367d72] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f6f66]"
    >
      {open ? <LuX aria-hidden className="size-4" /> : <LuShare2 aria-hidden className="size-4" />}
      {open ? "닫기" : `공유하기${count}`}
    </button>
  ) : (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={panelId}
      aria-label={shares ? `공유하기, 지금까지 ${fmt(shares)}명이 공유함` : "공유하기"}
      onClick={() => setOpen((v) => !v)}
      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-jade-deep px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-80"
    >
      {open ? <LuX aria-hidden className="size-3.5" /> : <LuShare2 aria-hidden className="size-3.5" />}
      {open ? "닫기" : `공유하기${count}`}
    </button>
  );

  return (
    <div className={garden ? "flex flex-col gap-2" : "flex w-full flex-col items-center gap-2"}>
      {garden ? trigger : (
        <div className="flex w-full flex-wrap justify-center gap-2">
          {trigger}
          {children}
        </div>
      )}
      {open && (
        <div id={panelId} className={`w-full rounded-2xl p-3 text-left ${garden ? "" : "max-w-xs"} ${panel}`}>
          <div className="grid grid-cols-2 gap-2">
            {kakaoShareEnabled && (
              <button type="button" onClick={() => void kakao()} disabled={busy !== null} className="col-span-2 flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#FEE500] px-3 text-sm font-bold text-[#191919] transition-opacity hover:opacity-90 disabled:opacity-60">
                <RiKakaoTalkFill aria-hidden className="size-5" />
                {busy === "kakao" ? "카카오톡 여는 중…" : "카카오톡으로 알리기"}
              </button>
            )}
            {canNative && (
              <button type="button" onClick={() => void native()} className={`flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${option}`}>
                <LuSend aria-hidden className="size-4" />
                다른 앱으로
              </button>
            )}
            <button type="button" onClick={() => void copy()} className={`flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${option} ${canNative ? "" : "col-span-2"}`}>
              {sharedNow ? <LuCheck aria-hidden className="size-4" /> : <LuCopy aria-hidden className="size-4" />}
              링크 복사
            </button>
            {!domestic && (
              <button type="button" onClick={() => void flyer()} disabled={busy !== null} className={`col-span-2 flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors disabled:opacity-60 ${option}`}>
                <LuImageDown aria-hidden className="size-4" />
                {busy === "flyer" ? "전단 만드는 중…" : "인스타 스토리용 전단 저장"}
              </button>
            )}
          </div>
        </div>
      )}
      {message && (
        <p role="status" className={`text-center text-[11px] leading-5 ${muted}`}>
          {message}
        </p>
      )}
    </div>
  );
}
