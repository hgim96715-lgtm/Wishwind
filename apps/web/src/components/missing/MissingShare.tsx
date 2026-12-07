"use client";

import { copyText } from "@/lib/share/copy";
import { useEffect, useId, useState } from "react";
import { LuCheck, LuCopy, LuImageDown, LuSend, LuShare2, LuX } from "react-icons/lu";
import { RiKakaoTalkFill } from "react-icons/ri";
import { fetchFileStats, fileUrl, recordFileEvent, type ShareChannel } from "@/lib/files/client";
import type { MissingSource } from "@/lib/missing/types";
import { kakaoShareEnabled, shareToKakao } from "@/lib/share/kakao";
import { useT } from "@/i18n/client";
import { FlyerPreview, type FlyerFile } from "@/components/common/FlyerPreview";

export interface MissingShareTarget {
  id: string;
  name: string;
  source: MissingSource;
  missingDate: string | null;
  place: string | null;
  /** 공식 제보 창구 이름 (FBI 자료). 국내 자료는 182로 안내함 */
  tipLabel?: string;
}


/** 인스타 스토리용 전단 저장: 실종자 자료 이용 조건 문의 중이라 잠시 숨김. 답을 받으면 true로 */
const FLYER_ENABLED = false;
/** 실종자 공유하기 전체: 같은 이유로 잠시 숨김 (브리핑룸 카드는 함께 놓인 버튼만 남김) */
export const MISSING_SHARE_ENABLED = false;

/**
 * 실종자 한 분의 정보를 나누는 버튼 + 펼침 패널.
 * "기억하기"보다 실제로 찾는 데 보탬이 되는 행동이 공유라서 카드의 첫 번째 버튼으로 둠.
 * - 숫자: 하루 1인 1회로 센 공유 수 (file_events)
 * - 국내(안전Dream) 자료는 사진 이용 조건 확인 전이라 스토리 전단을 만들지 않음 (미리보기 이미지는 사진 대신 182 안내)
 */
export function MissingShare({ person, tone = "garden", children }: { person: MissingShareTarget; tone?: "garden" | "site"; /** 공유하기 버튼과 같은 줄에 놓을 다른 버튼 */ children?: React.ReactNode }) {
  const { t, locale } = useT();
  const s = t.share;
  const fmt = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "ko-KR");
  const [open, setOpen] = useState(false);
  const [shares, setShares] = useState<number | null>(null);
  const [sharedNow, setSharedNow] = useState(false);
  const [busy, setBusy] = useState<ShareChannel | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [canNative, setCanNative] = useState(false);
  const [flyerFile, setFlyerFile] = useState<FlyerFile | null>(null);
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

  const title = s.title(person.name);

  const done = (channel: ShareChannel, text: string) => {
    void recordFileEvent("missing", person.id, "SHARE", channel);
    // 하루에 한 번만 세므로 처음 나눴을 때만 화면 숫자를 올림
    if (!sharedNow) setShares((n) => (n === null ? n : n + 1));
    setSharedNow(true);
    setMessage(text);
  };

  const url = (source = "share") => fileUrl("missing", person.id, source);

  const kakao = async () => {
    setBusy("kakao");
    try {
      await shareToKakao(url("kakao"));
      done("kakao", s.kakaoDone);
    } catch {
      setMessage(s.kakaoFailed);
    } finally {
      setBusy(null);
    }
  };

  const native = async () => {
    try {
      await navigator.share({ title, url: url() });
      done("native", s.nativeDone);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setMessage(s.nativeFailed);
    }
  };

  // 복사가 막힌 브라우저면 링크를 바로 보여 줘서 길게 눌러 복사할 수 있게 함
  const [manualUrl, setManualUrl] = useState<string | null>(null);
  const copy = async () => {
    const link = url();
    if (await copyText(link)) { setManualUrl(null); done("link", s.copyDone); }
    else { setManualUrl(link); setMessage(s.copyFailed); }
  };

  const flyer = async () => {
    setBusy("flyer");
    try {
      const res = await fetch(`/api/flyer/missing/${encodeURIComponent(person.id)}`);
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const file = new File([blob], `${s.title(person.name.slice(0, 30))}.png`, { type: "image/png" });
      // 바로 공유·내려받기를 부르지 않고 먼저 보여 줌 (아이폰·앱 안 브라우저에서 조용히 실패하던 문제)
      setFlyerFile({ url: URL.createObjectURL(blob), file });
    } catch {
      setMessage(s.flyerFailed);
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
      aria-label={shares ? s.buttonLabel(fmt(shares)) : s.button}
      onClick={() => setOpen((v) => !v)}
      className="mc-soft w-full"
    >
      {open ? <LuX aria-hidden className="size-4" /> : <LuShare2 aria-hidden className="size-4" />}
      {open ? s.close : `${s.button}${count}`}
    </button>
  ) : (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={panelId}
      aria-label={shares ? s.buttonLabel(fmt(shares)) : s.button}
      onClick={() => setOpen((v) => !v)}
      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-jade-deep px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-80"
    >
      {open ? <LuX aria-hidden className="size-3.5" /> : <LuShare2 aria-hidden className="size-3.5" />}
      {open ? s.close : `${s.button}${count}`}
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
                {busy === "kakao" ? s.kakaoOpening : s.kakao}
              </button>
            )}
            {canNative && (
              <button type="button" onClick={() => void native()} className={`flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${option}`}>
                <LuSend aria-hidden className="size-4" />
                {s.native}
              </button>
            )}
            <button type="button" onClick={() => void copy()} className={`flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${option} ${canNative ? "" : "col-span-2"}`}>
              {sharedNow ? <LuCheck aria-hidden className="size-4" /> : <LuCopy aria-hidden className="size-4" />}
              {s.copy}
            </button>
            {FLYER_ENABLED && <button type="button" onClick={() => void flyer()} disabled={busy !== null} className={`col-span-2 flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors disabled:opacity-60 ${option}`}>
              <LuImageDown aria-hidden className="size-4" />
              {busy === "flyer" ? s.flyerMaking : s.flyer}
            </button>}
          </div>
          {manualUrl && (
            <input readOnly value={manualUrl} aria-label={s.copy} onFocus={(e) => e.currentTarget.select()} autoFocus className="mt-2 h-10 w-full rounded-lg border border-current/20 bg-white/70 px-3 text-xs" />
          )}
        </div>
      )}
      {message && (
        <p role="status" className={`text-center text-[0.6875rem] leading-5 ${muted}`}>
          {message}
        </p>
      )}
      {flyerFile && (
        <FlyerPreview
          flyer={flyerFile}
          onClose={() => { URL.revokeObjectURL(flyerFile.url); setFlyerFile(null); }}
          onShared={() => done("flyer", s.flyerSaved)}
        />
      )}
    </div>
  );
}
