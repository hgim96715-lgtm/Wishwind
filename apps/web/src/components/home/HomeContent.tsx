"use client";

import { FontSizeToggle } from "@/components/common/FontSizeToggle";
import { createPortal } from "react-dom";

import Image from "next/image";
import Link from "@/i18n/Link";
import { useEffect, useState } from "react";
import { LuArrowRight, LuHeart, LuHeartHandshake, LuX, LuMenu, LuMail, LuFileSearch, LuSearch, LuNewspaper, LuHistory, LuBookOpen } from "react-icons/lu";
import { FaInstagram, FaYoutube } from "react-icons/fa";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { LangSwitch } from "@/components/common/LangSwitch";
import { HomeConnectionNotice } from "@/components/home/HomeConnectionNotice";
import { RoomBlades } from "@/components/home/RoomBlades";
import { HomeLangProvider, useLang } from "@/components/home/HomeLangContext";
import { INSTAGRAM_URL, SUPPORT_URL, SUPPORT_URL_KO, YOUTUBE_URL } from "@/lib/site";
import { useT } from "@/i18n/client";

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
  instagram: "인스타그램 @wishwind.log",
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
  instagram: "Instagram @wishwind.log",
  contact: "Contact",
};

const NAV_LINKS = [
  { href: "/cases", key: "cases", icon: LuFileSearch },
  { href: "/missing", key: "missing", icon: LuSearch },
  { href: "/briefing", key: "briefing", icon: LuNewspaper },
  { href: "/changes", key: "changes", icon: LuHistory },
  { href: "/contact", key: "contact", icon: LuMail },
  { href: "/principles", key: "principles", icon: LuBookOpen },
] as const;

/** 모바일 슬라이드 드로어 */
export function MobileDrawer({ open, onClose, accountLink, mode = "menu" }: { open: boolean; onClose: () => void; accountLink?: React.ReactNode; mode?: "menu" | "my" }) {
  const { t, locale } = useT();
  // "my": 휴대폰 탭바의 '마이'에서 열 때. 방 목록은 탭바에 있으니 빼고 설정·내 기록·도움만
  const my = mode === "my";
  const title = my ? (locale === "en" ? "Me" : "마이") : t.nav.menu;
  // usePathname은 [slug] 같은 동적 페이지를 미리 만드는 중에 빌드를 막음 → 메뉴가 열려(=브라우저일 때) 그릴 때만 주소를 읽음
  const pathname = typeof window === "undefined" ? "/" : window.location.pathname.replace(/^\/en(?=\/|$)/, "") || "/";

  // 메뉴가 열린 동안 뒤 페이지 스크롤을 막음. body를 position:fixed로 고정하면 아이폰이 위·아래 막대를 접지 못해
  // 메뉴 아래가 막대에 가려졌음 → 관리실 메뉴처럼 html 스크롤만 잠그고, 배경 터치는 backdrop의 touch-none으로 막음
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement.style;
    const prevOverflow = html.overflow;
    html.overflow = "hidden";
    document.documentElement.classList.add("site-menu-open");
    // 아이폰 위(상태 표시줄·주소창)·아래 막대는 theme-color·바탕색을 보고 칠해짐.
    // 평소엔 풍경 하늘색(초록빛)이라 메뉴 옆에서 따로 놀았음 → 열려 있는 동안만 메뉴 바탕색으로 맞추고 닫으면 되돌림
    const panelBg = getComputedStyle(document.querySelector(".site-drawer") ?? document.documentElement).getPropertyValue("--background").trim();
    const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    const prevMetas = metas.map((m) => ({ m, content: m.content, media: m.getAttribute("media") }));
    const prevHtmlBg = document.documentElement.style.backgroundColor;
    const prevHtmlImage = document.documentElement.style.backgroundImage;
    const prevBodyBg = document.body.style.backgroundColor;
    const prevBodyImage = document.body.style.backgroundImage;
    if (panelBg) {
      metas.forEach((m) => { m.removeAttribute("media"); m.content = panelBg; });
      document.documentElement.style.backgroundColor = panelBg;
      document.documentElement.style.backgroundImage = "none";
      document.body.style.backgroundColor = panelBg;
      document.body.style.backgroundImage = "none";
    }
    return () => {
      html.overflow = prevOverflow;
      document.documentElement.classList.remove("site-menu-open");
      prevMetas.forEach(({ m, content, media }) => { m.content = content; if (media) m.setAttribute("media", media); });
      document.documentElement.style.backgroundColor = prevHtmlBg;
      document.documentElement.style.backgroundImage = prevHtmlImage;
      document.body.style.backgroundColor = prevBodyBg;
      document.body.style.backgroundImage = prevBodyImage;
    };
  }, [open]);

  // 머리말이 다른 쌓임 맥락(z-20) 안에 있어서, 페이지의 카드(z-30 등)가 메뉴 위로 올라오던 문제 → body로 꺼내 그림
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="site-drawer-layer fixed inset-0 z-50">
      {open && (
        <div
          className="absolute inset-0 touch-none bg-black/40 backdrop-blur-sm"
          onClick={onClose}
          aria-hidden
        />
      )}
      {open && <div
        role="dialog"
        aria-modal
        aria-label={title}
        // h-dvh는 아이폰 도구 막대가 접히는 순간 화면보다 짧아져 아래가 비었음 → 위·아래 끝에 붙임 (inset-y-0)
        // 안의 링크(관리실로 돌아가기처럼 바깥에서 받은 링크 포함)를 누르면 메뉴를 먼저 닫음
        onClickCapture={(e) => { if ((e.target as HTMLElement).closest("a")) onClose(); }}
        className="site-drawer absolute inset-y-0 right-0 flex w-[min(16.5rem,82vw)] flex-col overflow-y-auto overscroll-contain bg-background shadow-[-12px_0_32px_-12px_rgb(0_0_0/0.35)]"
        style={{ backgroundImage: "linear-gradient(var(--dots) 1px, transparent 1px), linear-gradient(90deg, var(--dots) 1px, transparent 1px)", backgroundSize: "22px 22px" }}
      >
        <div className="flex items-center gap-3 border-b border-dashed border-ink-faint/70 px-5 pb-4 pt-6">
          <Image src="/images/brand/icon-512.png" alt="" width={96} height={96} className="size-12 shrink-0 rotate-[-4deg] rounded-full object-cover shadow-[0_3px_8px_-2px_rgb(0_0_0/0.35)] ring-2 ring-surface" />
          <span className="font-display text-xl font-extrabold">{title}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.nav.close}
            className="ml-auto inline-flex size-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground"
          >
            <LuX className="size-5" />
          </button>
        </div>

        <nav className="shrink-0 px-5 pt-4 pb-[calc(env(safe-area-inset-bottom)+2rem)]">
          {/* 언어는 머리말 칩으로 꺼냄. 자주 안 바꾸는 낮·밤은 메뉴 안에 이름을 붙여 둠 (모바일 머리말을 가볍게) */}
          <div className="mb-3 divide-y divide-line rounded-md border border-line bg-surface/90 shadow-[0_1px_0_rgb(0_0_0/0.04)]">
            <div className="px-3 py-2.5"><ThemeToggle label /></div>
            <div className="px-3 py-2.5"><FontSizeToggle /></div>
          </div>
          <div className="mb-4">{accountLink}</div>
          <ul className="space-y-2">
            {NAV_LINKS.filter((l) => !my || l.key === "contact" || l.key === "principles").map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={onClose}
                  aria-current={pathname === l.href || pathname.startsWith(l.href + "/") ? "page" : undefined}
                  className="flex items-center gap-3 rounded-md border border-line border-l-[3px] border-l-ink-faint bg-surface/90 px-3 py-3.5 font-display text-[1rem] font-bold shadow-[0_1px_0_rgb(0_0_0/0.04)] transition-colors hover:border-l-brand-fg active:bg-surface aria-[current=page]:border-l-brand-fg aria-[current=page]:bg-clay-wash"
                >
                  <l.icon aria-hidden className="size-[18px] shrink-0 text-jade-ink" />
                  <span className="min-w-0 flex-1">{t.nav[l.key]}</span>
                  <LuArrowRight aria-hidden className="size-4 shrink-0 text-muted/60" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="relative mt-8 rotate-[0.6deg] rounded-md border border-line bg-surface px-3 pb-3 pt-5 shadow-[0_6px_14px_-8px_rgb(0_0_0/0.4)]">
            <span aria-hidden className="absolute -top-2.5 left-1/2 h-5 w-20 -translate-x-1/2 rotate-[-3deg] bg-[#e3cf8f]/80 shadow-sm" />
            <Link href="/help" onClick={onClose} className="mb-2 flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-black/5 dark:hover:bg-white/5">
              <LuHeartHandshake aria-hidden className="size-4 shrink-0 text-jade-ink" />
              {t.nav.help}<LuArrowRight aria-hidden="true" className="ml-auto size-4 shrink-0" />
            </Link>
            {t.help.note && <p className="mb-1 px-2.5 text-[0.6875rem] text-muted">{t.help.note}</p>}
            <div className="flex flex-col gap-1.5 text-xs">
              {[
                { label: t.help.emergency, n: "112", color: "text-[#b04a3a] dark:text-[#e59a86]" },
                { label: t.help.missing, n: "182", color: "text-[#2f7468] dark:text-[#8fcfc2]" },
                { label: t.help.crisis, n: "109", color: "text-[#3f6390] dark:text-[#9fbbe0]" },
              ].map((c) => <a key={c.n} href={`tel:${c.n}`} aria-label={t.help.callAria(c.label, c.n)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-black/5 dark:hover:bg-white/5 ${c.color}`}><span className="font-medium">{c.label}</span><span className="font-semibold tabular-nums">{c.n}</span></a>)}
            </div>
          </div>
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" onClick={onClose} aria-label="위시윈드 인스타그램 (새 창)" className="mt-5 inline-flex items-center gap-2 px-3 py-2 text-xs text-muted transition-colors hover:text-foreground">
            <FaInstagram aria-hidden="true" className="size-4" />
            <span>@wishwind.log</span>
          </a>
        </nav>
      </div>}
    </div>,
    document.body,
  );
}

export function SiteMenu({ accountLink }: { accountLink?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { t } = useT();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={t.nav.openMenu} aria-expanded={open} className="site-menu-btn inline-flex size-9 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-surface hover:text-foreground">
        <LuMenu className="size-[22px]" />
      </button>
      <MobileDrawer open={open} onClose={() => setOpen(false)} accountLink={accountLink} />
    </>
  );
}

export function HomeMobileHeader({ accountLink, overlay = false }: { accountLink?: React.ReactNode; overlay?: boolean }) {
  return (
    // 모바일 머리 (md 미만). overlay면 홈·바람 브리핑처럼 풍경 그림 위에 겹쳐 놓음
    <div data-on-night={overlay || undefined} className={`flex items-center justify-between gap-4 max-[319px]:gap-1 md:hidden ${overlay ? "absolute inset-x-0 top-0 z-20 px-6 pt-5" : "mb-6"}`}>
      <Link href="/" aria-label="Wishwind 홈으로"><Image src="/wishwind-baramong-light-480.webp" alt="Wishwind" width={480} height={209} priority className="brand-logo home-brand-logo h-[3.25rem] w-auto max-[319px]:h-9 max-[239px]:h-6" /></Link>
      <div className="flex shrink-0 items-center gap-1.5 max-[319px]:gap-1">
        <LangSwitch />
        <SiteMenu accountLink={accountLink} />
      </div>
    </div>
  );
}

const HELP = [
  { key: "emergency", n: "112", color: "#d4553f" },
  { key: "missing", n: "182", color: "#3f8f84" },
  { key: "mental", n: "109", color: "#4f78a8" },
] as const;

function HomeContentInner({ children, accountLink, top, hero }: { children: React.ReactNode; accountLink?: React.ReactNode; top?: React.ReactNode; hero?: React.ReactNode }) {
  const { lang } = useLang();
  return (
    <div className="home-scene flex min-h-screen flex-1 flex-col">
      <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 pb-12">
        {/* PC 머리 (md 이상) */}
        <div data-on-night className="absolute top-6 right-6 z-20 hidden items-center gap-2.5 md:flex">
          <LangSwitch />
          <ThemeToggle />
          <SiteMenu accountLink={accountLink} />
        </div>
        <HomeMobileHeader accountLink={accountLink} overlay />

        {/* 첫 화면: 사건 하나가 바람개비 하나인 언덕 */}
        {hero}
        <HomeConnectionNotice />
        <section className="home-note" aria-label={lang === "ko" ? "위시윈드의 마음" : "The heart of Wishwind"}>
          <div>
            <span className="home-note__label">OUR WISH</span>
            <p>{lang === "ko" ? "기억은 잊힌 이야기를 다시 세상과 잇는 일." : "Remembering brings a forgotten story back into the world."}</p>
          </div>
          <Link href="/principles">{lang === "ko" ? "우리가 기록하는 이유" : "Why we keep records"}</Link>
        </section>
        <RoomBlades lang={lang} />
        {top}

        {children}


      </main>
    </div>
  );
}

export function HomeFooter() {
  const { lang } = useLang();
  const t = lang === "ko" ? KO : EN;
  const helpLabel = { emergency: t.emergencyLabel, missing: t.missingLabel, mental: t.mentalLabel };
  return <>
        {/* 도움이 필요할 때: 언덕의 맨 아래, 늘 같은 자리 */}
        <section aria-labelledby="home-help-title" className="mt-8 flex flex-col gap-5 border-t border-line pt-8 md:flex-row md:items-center md:justify-between">
          <Link href="/help" className="group flex items-center gap-4">
            <Image src="/images/rooms/help-character.webp" alt="" width={128} height={128} unoptimized className="size-16 shrink-0 object-contain transition-transform duration-300 group-hover:-translate-y-1" />
            <span>
              <span id="home-help-title" className="block text-lg font-bold group-hover:text-brand-fg">{t.helpTitle}</span>
              <span className="mt-0.5 block text-sm text-muted">{t.helpSub}</span>
            </span>
          </Link>
          <div className="flex flex-wrap gap-2">
            {HELP.map((c) => (
              <a
                key={c.n}
                href={`tel:${c.n}`}
                aria-label={`${helpLabel[c.key]} ${c.n} 전화 걸기`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-4 text-sm transition-transform hover:-translate-y-0.5"
              >
                <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: c.color }} />
                <span className="text-muted">{helpLabel[c.key]}</span>
                <span className="font-bold tabular-nums">{c.n}</span>
              </a>
            ))}
          </div>
        </section>

        <footer className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer noopener" aria-label={t.instagram} className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
            <FaInstagram aria-hidden="true" className="size-4" />
            <span>@wishwind.log</span>
          </a>
          <a href={YOUTUBE_URL} target="_blank" rel="noreferrer noopener" aria-label={lang === "ko" ? "위시윈드 유튜브" : "Wishwind YouTube"} className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
            <FaYoutube aria-hidden="true" className="size-4" />
            <span>YouTube</span>
          </a>
          <a href="mailto:wishwind.log@gmail.com" className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
            <LuMail aria-hidden="true" className="size-4" />
            <span>{t.contact}</span>
          </a>
          {(lang === "ko" ? SUPPORT_URL_KO : SUPPORT_URL) && (
            <a href={lang === "ko" ? SUPPORT_URL_KO : SUPPORT_URL} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-2 font-semibold text-brand-fg transition-colors hover:text-foreground">
              <LuHeart aria-hidden="true" className="size-4" />
              <span>{lang === "ko" ? "위시윈드 응원하기" : "Support Wishwind"}</span>
            </a>
          )}
          <Link href="/principles" className="transition-colors hover:text-foreground">{lang === "ko" ? "운영 원칙" : "Principles"}</Link>
          <Link href="/privacy" className="transition-colors hover:text-foreground">{lang === "ko" ? "개인정보처리방침" : "Privacy"}</Link>
          <p className="text-subtle md:ml-auto">© Wishwind</p>
        </footer>
  </>;
}

export function HomeContent({ children, accountLink, top, hero }: { children: React.ReactNode; accountLink?: React.ReactNode; top?: React.ReactNode; hero?: React.ReactNode }) {
  return (
    <HomeLangProvider>
      <HomeContentInner accountLink={accountLink} top={top} hero={hero}>{children}</HomeContentInner>
    </HomeLangProvider>
  );
}
