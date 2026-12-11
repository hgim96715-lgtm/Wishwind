import Image from "next/image";
import { Suspense } from "react";
import { getLocale } from "@/i18n/server";
import { AccountLink } from "@/components/home/AccountLink";
import { HomeLogo } from "@/components/common/HomeLogo";
import { LangSwitch } from "@/components/common/LangSwitch";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { SiteMenu } from "@/components/home/HomeContent";
import { HomeLangProvider } from "@/components/home/HomeLangContext";
import { Footer } from "@/components/home/v2/Sections";
import { v2Fonts } from "./fonts";

/**
 * 새 방 페이지 공통 틀: 홈과 같은 종이 바탕·머리말·바닥글.
 * 안쪽의 기존 카드들도 .hv2 토큰(--surface, --line …)을 따라 같은 결로 보임
 */
export async function PageShell({ room, children }: { room: Room; children: React.ReactNode }) {
  const locale = await getLocale();
  const lang = locale === "en" ? "en" : "ko";
  return (
    <HomeLangProvider>
      <div className={`hv2 pv2 ${v2Fonts}`} data-room={room}>
        <header className="hv2-head">
          <HomeLogo className="hv2-head__logo" />
          <div className="hv2-head__tools">
            <LangSwitch />
            <span className="hidden md:inline-flex"><ThemeToggle /></span>
            <SiteMenu accountLink={<Suspense fallback={null}><AccountLink /></Suspense>} />
          </div>
        </header>
        <main className="hv2-wrap pv2-main">{children}</main>
        <div className="hv2-wrap"><Footer lang={lang} /></div>
      </div>
    </HomeLangProvider>
  );
}

export type Room = "cases" | "briefing" | "reels" | "changes" | "help";

/** 방마다 바람개비 두 색 (홈 공간 카드와 같은 색) */
const ROOM_COLOR: Record<Room, [string, string]> = {
  cases: ["#c9785a", "#9d5a40"],
  briefing: ["#7f99b2", "#4f6c8c"],
  reels: ["#b98a6e", "#7d5a48"],
  changes: ["#d3a654", "#946d27"],
  help: ["#76a487", "#4f7f63"],
};

/** 방 첫머리: 수채 번짐 위에 천천히 도는 바람개비와 바라몽, 바람 줄기 */
export function PageHero({
  room,
  eyebrow,
  title,
  lede,
  character,
  children,
  facts,
}: {
  room: Room;
  eyebrow: string;
  title: string;
  lede: string;
  /** /images/rooms/{character}-character.webp */
  character: string;
  children?: React.ReactNode;
  facts?: React.ReactNode;
}) {
  const [c, f] = ROOM_COLOR[room];
  return (
    <section className="pv2-hero" style={{ "--room": c, "--room-2": f } as React.CSSProperties}>
      <div className="pv2-hero__copy">
        <p className="hv2-eyebrow">{eyebrow}</p>
        <h1 className="pv2-title">{title}</h1>
        <p className="pv2-lede">{lede}</p>
        {children}
      </div>
      <div className="pv2-stage" aria-hidden>
        <span className="pv2-stage__wash" />
        <svg viewBox="0 0 220 120" className="pv2-stage__wind">
          <path d="M6 40 C 50 18 90 62 136 38 S 200 30 214 44" />
          <path d="M18 78 C 62 60 104 96 150 72 S 196 70 210 80" />
        </svg>
        <svg viewBox="-60 -60 120 120" className="pv2-stage__pin">
          {[0, 90, 180, 270].map((r, i) => (
            <path key={r} transform={`rotate(${r})`} d="M0 0 L0 -54 Q35 -51 39 -15 Z" fill={i % 2 ? f : c} opacity={0.88} />
          ))}
          <circle r="5" fill="#fff8ea" />
        </svg>
        <span className="pv2-stage__stick" />
        <Image src={`/images/rooms/${character}-character.webp`} alt="" width={256} height={256} unoptimized priority className="pv2-stage__char" />
      </div>
      {facts && <div className="pv2-facts">{facts}</div>}
    </section>
  );
}

/** 구역 제목: 영문 작은 머리 + 고운 바탕 제목 + 한 줄 설명 */
export function SectionHead({ id, eyebrow, title, sub, children }: { id?: string; eyebrow?: string; title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="pv2-sechead">
      <div className="min-w-0">
        {eyebrow && <p className="hv2-eyebrow">{eyebrow}</p>}
        <h2 id={id} className="pv2-h2">{title}</h2>
        {sub && <p className="pv2-sub">{sub}</p>}
      </div>
      {children}
    </div>
  );
}
