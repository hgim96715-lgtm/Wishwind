"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { LuArrowRight, LuHeartHandshake, LuX, LuMenu, LuMail } from "react-icons/lu";
import { FaInstagram, FaYoutube } from "react-icons/fa";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { HomeConnectionNotice } from "@/components/home/HomeConnectionNotice";
import { RoomGrid } from "@/components/home/RoomGrid";
import { HomeLangProvider, useLang } from "@/components/home/HomeLangContext";
import { INSTAGRAM_URL, YOUTUBE_URL } from "@/lib/site";

const KO = {
  headline: (
    <>
      작은 바람이 모이면,
      <br />
      바람개비가 돕니다.
    </>
  ),
  body: "지난 사건을 함께 기억하고, 실종된 사람이 돌아오기를, 같은 일이 다시 없기를 바랍니다.",
  tagline: "Wishwind는 바람(wind)과 바람(wish)을 함께 담은 이름입니다.",
  helpTitle: "도움이 필요할 때",
  helpSub: "신고·상담 번호를 상황별로 모았습니다",
  helpCTA: "도움이 필요할 때",
  emergencyLabel: "긴급",
  missingLabel: "실종",
  mentalLabel: "마음",
  instagram: "인스타그램 @wishwind.official",
  contact: "문의",
};

const EN = {
  headline: (
    <>
      When small wishes gather,
      <br />
      the windmill turns.
    </>
  ),
  body: "We remember past incidents together, and wish for the missing to return — and for such things never to happen again.",
  tagline: "Wishwind holds both wind and wish in its name.",
  helpTitle: "Need help?",
  helpSub: "Emergency and support numbers, by situation",
  helpCTA: "Get help",
  emergencyLabel: "Emergency",
  missingLabel: "Missing",
  mentalLabel: "Crisis",
  instagram: "Instagram @wishwind.official",
  contact: "Contact",
};

const NAV_LINKS = [
  { href: "/cases", label: "사건방" },
  { href: "/missing", label: "실종자들의 정원" },
  { href: "/briefing", label: "브리핑룸" },
  { href: "/changes", label: "사건이 바꾼 것들" },
  { href: "/contact", label: "문의하기" },
  { href: "/principles", label: "운영 원칙" },
];

/** 모바일 슬라이드 드로어 */
function MobileDrawer({ open, onClose, accountLink }: { open: boolean; onClose: () => void; accountLink?: React.ReactNode }) {
  const { lang, toggle } = useLang();

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
          aria-hidden
        />
      )}
      {open && <div
        role="dialog"
        aria-modal
        aria-label="메뉴"
        className="fixed inset-y-0 right-0 z-50 flex w-72 flex-col bg-background shadow-2xl transition-transform duration-300"
        style={{ transform: open ? "translateX(0)" : "translateX(100%)" }}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <span className="text-sm font-semibold">메뉴</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-full p-1.5 text-muted transition-colors hover:bg-surface hover:text-foreground"
          >
            <LuX className="size-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-5 py-4">
          <button
            type="button"
            onClick={() => { toggle(); onClose(); }}
            className="mb-4 w-full rounded-lg border border-line py-2.5 text-sm font-medium text-muted transition-colors hover:border-foreground/30 hover:text-foreground"
          >
            {lang === "ko" ? "🌐 Switch to English" : "🌐 한국어로 보기"}
          </button>
          <div className="mb-4">{accountLink}</div>
          <ul className="space-y-1">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={onClose}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-surface"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-xl border border-[#d9cdb8] bg-[#fbf6ea] px-3 py-3 dark:border-line dark:bg-surface">
            <Link href="/help" onClick={onClose} className="mb-2 flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-black/5 dark:hover:bg-white/5">
              <LuHeartHandshake aria-hidden className="size-4 shrink-0 text-jade-ink" />
              {lang === "ko" ? "도움이 필요할 때" : "Need help?"}<LuArrowRight aria-hidden="true" className="ml-auto size-4 shrink-0" />
            </Link>
            <div className="flex flex-col gap-1.5 text-xs">
              {[
                { label: lang === "ko" ? "긴급" : "Emergency", n: "112", color: "text-[#c0392b]" },
                { label: lang === "ko" ? "실종" : "Missing", n: "182", color: "text-teal-600 dark:text-teal-300" },
                { label: lang === "ko" ? "마음" : "Crisis", n: "109", color: "text-blue-600 dark:text-blue-300" },
              ].map((c) => <a key={c.n} href={`tel:${c.n}`} aria-label={`${c.label} ${c.n} 전화 걸기`} className={`flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-black/5 dark:hover:bg-white/5 ${c.color}`}><span className="font-medium">{c.label}</span><span className="font-semibold tabular-nums">{c.n}</span></a>)}
            </div>
          </div>
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" onClick={onClose} aria-label="위시윈드 인스타그램 (새 창)" className="mt-5 inline-flex items-center gap-2 px-3 py-2 text-xs text-muted transition-colors hover:text-foreground">
            <FaInstagram aria-hidden="true" className="size-4" />
            <span>@wishwind.official</span>
          </a>
        </nav>
      </div>}
    </>
  );
}

export function SiteMenu({ accountLink }: { accountLink?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="메뉴 열기" aria-expanded={open} className="rounded-full p-1.5 text-muted transition-colors hover:bg-surface hover:text-foreground">
        <LuMenu className="size-5" />
      </button>
      <MobileDrawer open={open} onClose={() => setOpen(false)} accountLink={accountLink} />
    </>
  );
}

export function HomeMobileHeader({ accountLink }: { accountLink?: React.ReactNode }) {
  return (
    <>
      {/* 모바일 헤더 (md 미만) */}
      <div className="mb-6 flex items-center justify-between gap-4 max-[319px]:gap-1 md:hidden">
        <Link href="/" aria-label="Wishwind 홈으로"><Image src="/wishwind-logo-light-480.webp" alt="Wishwind" width={120} height={40} priority className="brand-logo home-brand-logo h-[2.375rem] w-auto max-[319px]:h-7 max-[239px]:h-5" /></Link>
        <div className="flex shrink-0 items-center gap-2 max-[319px]:gap-1">
          {/* 바람개비 토글 (레이블 숨김) */}
          <ThemeToggle />
          <SiteMenu accountLink={accountLink} />
        </div>
      </div>


    </>
  );
}

function HomeContentInner({ children, accountLink, top }: { children: React.ReactNode; accountLink?: React.ReactNode; top?: React.ReactNode }) {
  const { lang } = useLang();
  const t = lang === "ko" ? KO : EN;

  return (
    <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 pb-16 pt-6 md:pt-24">
      {/* PC 헤더 (md 이상) */}
      <div className="absolute top-6 right-6 hidden items-center gap-2 md:flex">
        <ThemeToggle />
        <SiteMenu accountLink={accountLink} />
      </div>

      <HomeMobileHeader accountLink={accountLink} />

      {/* 시안: 소개 문구 다음에 방 카드를 배치 */}
      <section className="mb-7 md:mb-9">
        <Image src="/wishwind-logo-light-480.webp" alt="Wishwind" width={720} height={240} priority className="brand-logo home-brand-logo mb-4 hidden h-12 w-auto md:block md:h-[4.125rem]" />
        <h1 className="text-[clamp(1.5rem,6vw,1.875rem)] font-bold leading-[1.25] tracking-tight md:text-4xl md:leading-tight">
          {t.headline}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-7 text-muted md:mt-4">{t.body}</p>
      </section>

      <HomeConnectionNotice />
      {/* 이번 주의 사건 파일: 참여를 한 곳에 모으려고 방 카드보다 먼저 둠 */}
      {top}
      <RoomGrid lang={lang} />

      {children}

      {/* Help banner — 한 줄 레이아웃 */}
      <div className="relative mt-6 rounded-xl border border-[#d9cdb8] bg-[#fbf6ea] px-2.5 py-3 max-[299px]:px-1.5 sm:px-4 dark:border-line dark:bg-surface">
        <Link href="/help" aria-label={t.helpTitle} className="absolute inset-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jade-ink" />
        <div className="pointer-events-none relative flex min-w-0 flex-nowrap items-center gap-1 min-[375px]:gap-1.5 sm:gap-2">
          <span className="flex shrink-0 items-center gap-1 whitespace-nowrap text-[clamp(10px,3vw,14px)] font-semibold text-foreground min-[375px]:mr-1 sm:mr-3 sm:gap-1.5">
            <LuHeartHandshake aria-hidden className="size-3 shrink-0 text-jade-ink max-[350px]:hidden sm:size-3.5" />
            <span className="max-[299px]:sr-only">{t.helpTitle}</span>
            <span aria-hidden="true" className="min-[300px]:hidden">{lang === "ko" ? "도움" : "Help"}</span>
          </span>
          <span aria-hidden className="min-w-0 flex-1" />
          {[
            { label: t.emergencyLabel, n: "112", color: "home-help-emergency" },
            { label: t.missingLabel, n: "182", color: "home-help-missing" },
            { label: t.mentalLabel, n: "109", color: "home-help-mental" },
          ].map((c) => (
            <a
              key={c.n}
              href={`tel:${c.n}`}
              aria-label={`${c.label} ${c.n}`}
              className={`pointer-events-auto shrink-0 whitespace-nowrap rounded-full border px-1.5 py-1 text-[clamp(9px,2.6vw,12px)] font-medium max-[299px]:px-1 sm:px-2 ${c.color}`}
            >
              <span className="max-[239px]:sr-only">{c.label} </span><span className="font-semibold tabular-nums">{c.n}</span>
            </a>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-8 flex flex-wrap items-center justify-center gap-1.5 whitespace-nowrap border-t border-line pt-3 text-[clamp(9px,2.7vw,12px)] max-[299px]:gap-1 text-muted sm:gap-4 sm:text-sm">
        <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer noopener" aria-label={t.instagram} className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
          <FaInstagram aria-hidden="true" className="size-4" />
          <span className="max-[359px]:hidden">@wishwind.official</span>
        </a>
        <a href={YOUTUBE_URL} target="_blank" rel="noreferrer noopener" aria-label={lang === "ko" ? "위시윈드 유튜브" : "Wishwind YouTube"} className="inline-flex items-center justify-center transition-colors hover:text-foreground">
          <FaYoutube aria-hidden="true" className="size-4" />
        </a>
        <a href="mailto:hgim96715@gmail.com" className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
          <LuMail aria-hidden="true" className="size-4" />
          <span>{t.contact}</span>
        </a>
        <Link href="/principles" className="transition-colors hover:text-foreground">{lang === "ko" ? "운영 원칙" : "Principles"}</Link>
        <Link href="/privacy" className="transition-colors hover:text-foreground">{lang === "ko" ? "개인정보처리방침" : "Privacy"}</Link>
        <p className="text-subtle">© Wishwind</p>
      </footer>
    </main>
  );
}

export function HomeContent({ children, accountLink, top }: { children: React.ReactNode; accountLink?: React.ReactNode; top?: React.ReactNode }) {
  return (
    <HomeLangProvider>
      <HomeContentInner accountLink={accountLink} top={top}>{children}</HomeContentInner>
    </HomeLangProvider>
  );
}
