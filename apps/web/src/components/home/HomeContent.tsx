"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { LuHeartHandshake, LuX, LuMenu } from "react-icons/lu";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { RoomGrid } from "@/components/home/RoomGrid";
import { HomeLangProvider, useLang } from "@/components/home/HomeLangContext";
import { INSTAGRAM_URL } from "@/lib/site";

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
  helpCTA: "도움받는 곳",
  emergencyLabel: "긴급",
  missingLabel: "실종",
  mentalLabel: "마음",
  instagram: "인스타그램 @wishwind.official",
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
};

const NAV_LINKS = [
  { href: "/cases", label: "사건방" },
  { href: "/missing", label: "실종자들의 정원" },
  { href: "/briefing", label: "브리핑룸" },
  { href: "/changes", label: "사건이 바꾼 것들" },
];

function LangToggleButton() {
  const { lang, toggle } = useLang();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={lang === "ko" ? "Switch to English" : "한국어로 보기"}
      className="inline-flex items-center rounded-full border border-line bg-transparent px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:border-foreground/30 hover:text-foreground"
    >
      {lang === "ko" ? "EN" : "한국어"}
    </button>
  );
}

/** 모바일 슬라이드 드로어 */
function MobileDrawer({ open, onClose, accountLink }: { open: boolean; onClose: () => void; accountLink?: React.ReactNode }) {
  const { lang, toggle } = useLang();

  return (
    <>
      {/* 오버레이 */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
          aria-hidden
        />
      )}
      {/* 드로어 */}
      <div
        role="dialog"
        aria-modal
        aria-label="메뉴"
        className="fixed inset-y-0 right-0 z-50 flex w-72 flex-col bg-background shadow-2xl transition-transform duration-300"
        style={{ transform: open ? "translateX(0)" : "translateX(100%)" }}
      >
        {/* 닫기 */}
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
          {/* 언어 전환 */}
          <button
            type="button"
            onClick={() => { toggle(); onClose(); }}
            className="mb-4 w-full rounded-lg border border-line py-2.5 text-sm font-medium text-muted transition-colors hover:border-foreground/30 hover:text-foreground"
          >
            {lang === "ko" ? "🌐 Switch to English" : "🌐 한국어로 보기"}
          </button>

          {/* 로그인 */}
          <div className="mb-4">{accountLink}</div>

          {/* 주요 페이지 */}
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

          {/* 도움 */}
          <div className="mt-6 rounded-xl border border-[#d9cdb8] bg-[#fbf6ea] px-3 py-3 dark:border-line dark:bg-surface">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <LuHeartHandshake aria-hidden className="size-3.5 text-jade-ink" />
              {lang === "ko" ? "도움이 필요할 때" : "Need help?"}
            </p>
            <div className="flex flex-col gap-1.5 text-xs">
              {[
                { label: lang === "ko" ? "긴급" : "Emergency", n: "112", color: "text-[#c0392b]" },
                { label: lang === "ko" ? "실종" : "Missing", n: "182", color: "text-teal-600 dark:text-teal-300" },
                { label: lang === "ko" ? "마음" : "Crisis", n: "109", color: "text-blue-600 dark:text-blue-300" },
              ].map((c) => (
                <a
                  key={c.n}
                  href={`tel:${c.n}`}
                  className={`flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-black/5 dark:hover:bg-white/5 ${c.color}`}
                >
                  <span className="font-medium">{c.label}</span>
                  <span className="font-semibold tabular-nums">{c.n}</span>
                </a>
              ))}
            </div>
          </div>
        </nav>
      </div>
    </>
  );
}

export function HomeMobileHeader({ accountLink }: { accountLink?: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  return (
    <>
      {/* 모바일 헤더 (md 미만) */}
      <div className="mb-6 flex items-center justify-between md:hidden">
        <Link href="/" aria-label="Wishwind 홈으로"><Image src="/wishwind-logo.png" alt="Wishwind" width={120} height={40} priority className="brand-logo h-8 w-auto" /></Link>
        <div className="flex items-center gap-2">
          {/* 바람개비 토글 (레이블 숨김) */}
          <ThemeToggle labelsHidden />
          {/* 햄버거 */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="메뉴 열기"
            className="rounded-full p-1.5 text-muted transition-colors hover:bg-surface hover:text-foreground"
          >
            <LuMenu className="size-5" />
          </button>
        </div>
      </div>

      {/* 모바일 드로어 */}
      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} accountLink={accountLink} />

    </>
  );
}

function HomeContentInner({ children, accountLink }: { children: React.ReactNode; accountLink?: React.ReactNode }) {
  const { lang } = useLang();
  const t = lang === "ko" ? KO : EN;

  return (
    <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 pb-16 pt-6 md:pt-24">
      {/* PC 헤더 (md 이상) */}
      <div className="absolute top-6 right-6 hidden items-center gap-2 md:flex">
        <LangToggleButton />
        <ThemeToggle />
        {accountLink}
      </div>

      <HomeMobileHeader accountLink={accountLink} />

      {/* 시안: 소개 문구 다음에 방 카드를 배치 */}
      <section className="mb-7 md:mb-9">
        <Image src="/wishwind-logo.png" alt="Wishwind" width={720} height={240} priority className="brand-logo mb-4 hidden h-12 w-auto md:block md:h-14" />
        <h1 className="text-[clamp(1.8rem,7vw,2.75rem)] font-bold leading-[1.18] tracking-tight md:text-4xl md:leading-tight">
          {t.headline}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-7 text-muted md:mt-4">{t.body}</p>
      </section>

      <RoomGrid lang={lang} />

      {children}

      {/* Help banner — 한 줄 레이아웃 */}
      <div className="relative mt-6 rounded-xl border border-[#d9cdb8] bg-[#fbf6ea] px-4 py-3 dark:border-line dark:bg-surface">
        <Link href="/help" aria-label={t.helpTitle} className="absolute inset-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jade-ink" />
        <div className="pointer-events-none relative flex flex-nowrap items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-foreground">
            <LuHeartHandshake aria-hidden className="size-3.5 text-jade-ink" />
            {t.helpTitle}
          </span>
          <span className="flex-1" aria-hidden />
          {[
            { label: t.emergencyLabel, n: "112", color: "text-[#c0392b] border-[#c0392b]/30 bg-[#c0392b]/8 dark:bg-[#c0392b]/15 dark:border-[#c0392b]/25" },
            { label: t.missingLabel, n: "182", color: "text-teal-600 border-teal-500/30 bg-teal-50 dark:text-teal-300 dark:bg-teal-900/20 dark:border-teal-400/25" },
            { label: t.mentalLabel, n: "109", color: "text-blue-600 border-blue-400/30 bg-blue-50 dark:text-blue-300 dark:bg-blue-900/20 dark:border-blue-400/25" },
          ].map((c) => (
            <a
              key={c.n}
              href={`tel:${c.n}`}
              aria-label={`${c.label} ${c.n}`}
              className={`pointer-events-auto shrink-0 rounded-full border px-2 py-0.5 text-[11px] ${c.color}`}
            >
              {c.label} <span className="font-semibold tabular-nums">{c.n}</span>
            </a>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-8 flex justify-center border-t border-line pt-5 text-sm text-muted">
        <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer noopener" className="transition-colors hover:text-foreground">
          {t.instagram}
        </a>
      </footer>
    </main>
  );
}

export function HomeContent({ children, accountLink }: { children: React.ReactNode; accountLink?: React.ReactNode }) {
  return (
    <HomeLangProvider>
      <HomeContentInner accountLink={accountLink}>{children}</HomeContentInner>
    </HomeLangProvider>
  );
}
