"use client";

import Image from "next/image";
import Link from "@/i18n/Link";
import { useEffect, useState } from "react";
import { FaInstagram, FaYoutube } from "react-icons/fa";
import { LuArrowRight, LuBookOpen, LuFileSearch, LuHeart, LuHistory, LuHouse, LuMail, LuNewspaper, LuSprout } from "react-icons/lu";
import { HomeReelCard } from "@/components/home/ReelCasesDisplay";
import { INSTAGRAM_URL, SUPPORT_URL, SUPPORT_URL_KO, YOUTUBE_URL } from "@/lib/site";
import type { ReelCaseItem } from "@/lib/cases/types";
import type { HomeData } from "./data";

export function Wish({ lang }: { lang: "ko" | "en" }) {
  const en = lang === "en";
  return (
    <section className="hv2-section" aria-labelledby="hv2-wish-title">
      <div className="hv2-wish hv2-reveal" data-trail>
        <p id="hv2-wish-title" className="hv2-eyebrow">Our wish</p>
        <p className="hv2-wish__quote">
          {en ? <>Remembering brings a <em>forgotten story</em> back into the world.</> : <>기억은 <em>잊힌 이야기</em>를<br />다시 세상과 잇는 일.</>}
        </p>
        <p className="hv2-lead mx-auto max-w-md">{en ? "We keep records gently, without spectacle, so no one is left forgotten." : "자극 대신 차분함으로, 한 사람의 이야기를 끝까지 기록합니다."}</p>
        <div className="mt-7"><Link href="/principles" className="hv2-cta">{en ? "Why we keep records" : "우리가 기록하는 이유"} <LuArrowRight aria-hidden /></Link></div>
      </div>
    </section>
  );
}

export function Gallery({ reels, total, lang }: { reels: ReelCaseItem[]; total: number | null; lang: "ko" | "en" }) {
  const en = lang === "en";
  if (reels.length === 0) return null;
  return (
    <section className="hv2-section" aria-labelledby="hv2-reels-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between hv2-reveal">
        <div>
          <p className="hv2-eyebrow">On screen{total ? ` · ${total}` : ""}</p>
          <h2 id="hv2-reels-title" className="hv2-h2 mt-3">{en ? "Cases in our videos" : "영상으로 다룬 사건"}</h2>
          <p className="hv2-lead">{en ? "Watch the short film, then read the full record." : "짧은 영상으로 만나고, 그 뒤의 기록까지 이어 읽어 보세요."}</p>
        </div>
        <Link href="/reels" className="hv2-cta hv2-cta--ghost self-start sm:self-auto">{en ? "All videos" : `영상 모두 보기${total ? ` (${total})` : ""}`} <LuArrowRight aria-hidden /></Link>
      </div>
      <ul className="hv2-posters">
        {reels.map((c, i) => (
          <li key={c.slug} className="min-w-0"><HomeReelCard c={c} eager={i < 2} latest={i === 0} /></li>
        ))}
      </ul>
    </section>
  );
}

const CALLS = [
  { n: "112", ko: "긴급", en: "Emergency", c: "#c4553f" },
  { n: "182", ko: "실종", en: "Missing", c: "#3f8f84" },
  { n: "109", ko: "마음", en: "Crisis", c: "#4f78a8" },
] as const;

export function StoriesAndHelp({ stories, lang }: { stories: HomeData["stories"]; lang: "ko" | "en" }) {
  const en = lang === "en";
  return (
    <section className="hv2-section" aria-labelledby="hv2-stories-title">
      <div className="flex items-end gap-3 hv2-reveal">
        <Image src="/images/rooms/changes-character.webp" alt="" width={256} height={256} className="w-16 shrink-0" />
        <div>
          <p className="hv2-eyebrow">Stories</p>
          <h2 id="hv2-stories-title" className="hv2-h2 mt-2">{en ? "Baramong's stories" : "바라몽의 이야기"}</h2>
        </div>
      </div>
      <p className="hv2-lead hv2-reveal">{en ? "Laws and habits a case left behind, as watercolor cards." : "사건이 남긴 법과 습관을 수채화 카드로 정리했어요."}</p>
      {stories.length > 0 && (
        <div className="hv2-stories">
          {stories.map((s) => (
            <Link key={s.id} href={`/changes/cards/${s.id}`} className="hv2-story">
              <div className="hv2-story__img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {s.image && <img src={s.image} alt="" loading="lazy" decoding="async" />}
              </div>
              <p className="hv2-story__t">{s.title}</p>
            </Link>
          ))}
        </div>
      )}
      <Link href="/changes" className="hv2-more">{en ? "All stories" : "이야기 모두 보기"} <LuArrowRight aria-hidden /></Link>

      <div className="hv2-help hv2-reveal" aria-labelledby="hv2-help-title">
        <Link href="/help" className="flex items-center gap-3">
          <Image src="/images/rooms/help-character.webp" alt="" width={128} height={128} unoptimized className="size-14 shrink-0 object-contain" />
          <span>
            <span id="hv2-help-title" className="block hv2-serif text-lg">{en ? "Need help?" : "도움이 필요할 때"}</span>
            <span className="hv2-meta block">{en ? "Emergency and support numbers" : "신고·상담 번호를 상황별로 모았어요"}</span>
          </span>
        </Link>
        <div className="hv2-help__calls md:col-start-3">
          {CALLS.map((c) => (
            <a key={c.n} href={`tel:${c.n}`} className="hv2-call" style={{ ["--c" as string]: c.c }} aria-label={en ? `${c.en}, call ${c.n}` : `${c.ko} ${c.n} 전화 걸기`}>
              <b>{c.n}</b><span>{en ? c.en : c.ko}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Footer({ lang }: { lang: "ko" | "en" }) {
  const en = lang === "en";
  const support = en ? SUPPORT_URL : SUPPORT_URL_KO;
  return (
    <footer className="hv2-foot">
      <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer noopener" aria-label={en ? "Instagram @wishwind.log" : "인스타그램 @wishwind.log"}><FaInstagram aria-hidden /> @wishwind.log</a>
      <a href={YOUTUBE_URL} target="_blank" rel="noreferrer noopener" aria-label={en ? "YouTube @wishwindlog" : "유튜브 @wishwindlog"}><FaYoutube aria-hidden /> @wishwindlog</a>
      <a href="mailto:wishwind.log@gmail.com"><LuMail aria-hidden /> {en ? "Contact" : "문의"}</a>
      {support && <a href={support} target="_blank" rel="noreferrer noopener" className="font-semibold text-[color:var(--accent)]"><LuHeart aria-hidden /> {en ? "Support Wishwind" : "위시윈드 응원하기"}</a>}
      <Link href="/principles"><LuBookOpen aria-hidden /> {en ? "Principles" : "운영 원칙"}</Link>
      <Link href="/privacy">{en ? "Privacy" : "개인정보처리방침"}</Link>
      <span className="text-[color:var(--ink-faint)] md:ml-auto">© Wishwind</span>
    </footer>
  );
}

const TABS = [
  { href: "/", ko: "홈", en: "Home", icon: LuHouse },
  { href: "/cases", ko: "사건방", en: "Cases", icon: LuFileSearch },
  { href: "/missing", ko: "정원", en: "Garden", icon: LuSprout },
  { href: "/changes", ko: "변화", en: "Changes", icon: LuHistory },
  { href: "/briefing", ko: "브리핑", en: "Briefing", icon: LuNewspaper },
] as const;

/** 휴대폰 하단 유리 탭바. 아래로 읽을 때는 숨고 위로 올리면 다시 나타남 (안전 영역 확보) */
export function TabBar({ lang }: { lang: "ko" | "en" }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY, raf = 0;
    const on = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        if (Math.abs(y - last) > 8) { setHidden(y > last && y > 400); last = y; }
      });
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => { window.removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, []);
  return (
    <nav className="hv2-tabbar" data-hidden={hidden || undefined} aria-label={lang === "en" ? "Main" : "주요 메뉴"}>
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className="hv2-tab" aria-current={t.href === "/" ? "page" : undefined}>
          <t.icon aria-hidden />{lang === "en" ? t.en : t.ko}
        </Link>
      ))}
    </nav>
  );
}
