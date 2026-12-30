"use client";

import { useEffect, useState } from "react";
import { LuDownload, LuHeart, LuShare2 } from "react-icons/lu";
import { copyText } from "@/lib/share/copy";
import { FlyerPreview, type FlyerFile } from "@/components/common/FlyerPreview";

const rememberKey = (slug: string) => {
  const viewer = document.cookie.match(/(?:^|; )dev_viewing_as_other=([^;]+)/)?.[1];
  return `wishwind:remember:${slug}${viewer ? `:${viewer}` : ""}`;
};

export function ReelCaseActions({ slug, title, lang }: { slug: string; title: string; lang: "ko" | "en" }) {
  const en = lang === "en";
  const caseUrl = `https://wishwind.org/cases/${encodeURIComponent(slug)}`;
  const [remembered, setRemembered] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flyerBusy, setFlyerBusy] = useState(false);
  const [flyer, setFlyer] = useState<FlyerFile | null>(null);
  const [status, setStatus] = useState("");
  useEffect(() => {
    try { setRemembered(localStorage.getItem(rememberKey(slug)) === "1"); } catch {}
  }, [slug]);
  const remember = async () => {
    if (busy) return;
    setBusy(true);
    const next = !remembered;
    try {
      const res = await fetch(`/api/files/case/${encodeURIComponent(slug)}/remember`, { method: next ? "POST" : "DELETE" });
      if (!res.ok) throw new Error("remember");
      setRemembered(next);
      try { if (next) localStorage.setItem(rememberKey(slug), "1"); else localStorage.removeItem(rememberKey(slug)); } catch {}
      setStatus(next ? (en ? "Remembered" : "함께 기억합니다") : (en ? "Removed" : "기억하기를 취소했음"));
    } catch { setStatus(en ? "Couldn't update. Try again." : "기억하기를 저장하지 못했음"); }
    finally { setBusy(false); }
  };
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title, url: caseUrl }); } catch { /* 공유 창을 닫은 경우 */ }
      return;
    }
    setStatus(await copyText(caseUrl) ? (en ? "Link copied" : "사건 링크를 복사했음") : (en ? "Couldn't copy" : "링크를 복사하지 못했음"));
  };
  const saveFlyer = async () => {
    if (flyerBusy) return;
    setFlyerBusy(true); setStatus("");
    try {
      const res = await fetch(`/api/flyer/case/${encodeURIComponent(slug)}`);
      if (!res.ok || !res.headers.get("content-type")?.startsWith("image/png")) throw new Error("flyer");
      const blob = await res.blob();
      const file = new File([blob], `${title.slice(0, 40)}.png`, { type: "image/png" });
      setFlyer({ url: URL.createObjectURL(blob), file });
    } catch { setStatus(en ? "Couldn't make the flyer" : "전단지를 불러오지 못했음"); }
    finally { setFlyerBusy(false); }
  };
  return <div className="reel-actions">
    <div className="reel-actions__buttons">
      <button className="reel-actions__button" type="button" onClick={() => void remember()} disabled={busy} aria-pressed={remembered}><LuHeart aria-hidden className={remembered ? "reel-actions__filled" : undefined} /><span>{en ? "Remember" : "기억하기"}</span></button>
      <button className="reel-actions__button" type="button" onClick={() => void share()}><LuShare2 aria-hidden /><span>{en ? "Share" : "공유"}</span></button>
      <button className="reel-actions__button" type="button" onClick={() => void saveFlyer()} disabled={flyerBusy}><LuDownload aria-hidden /><span>{flyerBusy ? (en ? "Preparing…" : "만드는 중…") : (en ? "Save flyer" : "전단지 저장")}</span></button>
    </div>
    {status && <p className="reel-actions__status" role="status">{status}</p>}
    {flyer && <FlyerPreview flyer={flyer} onClose={() => { URL.revokeObjectURL(flyer.url); setFlyer(null); }} />}
  </div>;
}
