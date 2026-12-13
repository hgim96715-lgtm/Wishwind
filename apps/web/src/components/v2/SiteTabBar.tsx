"use client";

import Image from "next/image";
import Link from "@/i18n/Link";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { LuHouse } from "react-icons/lu";
import { stripLocale } from "@/i18n/config";
import { useT } from "@/i18n/client";

/** 방마다 그 방의 바라몽 (홈만 집 모양) */
const TABS = [
  { href: "/", ko: "홈", en: "Home", img: null },
  { href: "/cases", ko: "사건 기록실", en: "Case Archive", img: "/images/rooms/cases-character.webp" },
  { href: "/missing", ko: "실종자들의 정원", en: "Garden of the Missing", img: "/images/rooms/missing-character.webp" },
  { href: "/changes", ko: "사건이 바꾼 것들", en: "What Changed", img: "/images/rooms/changes-character.webp" },
  { href: "/briefing", ko: "바람 브리핑", en: "Wind Briefing", img: "/images/rooms/briefing-character.webp" },
] as const;

const isOn = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

/**
 * 휴대폰 하단 5+1 분리형 유리 독 (모든 페이지 공통, 관리실 제외): 왼쪽 캡슐에 홈 · 방 네 곳의 바라몽,
 * 오른쪽에 떨어진 원형 MY(마이페이지: 로그인 안 해도 설정·도움, 로그인하면 내 기록).
 * 다른 앱처럼 스크롤해도 늘 제자리에 있음
 */
export function SiteTabBar() {
  const path = stripLocale(usePathname());
  const { locale } = useT();
  const en = locale === "en";
  const meOn = path === "/me" || path === "/login";
  const dockRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sync = () => {
      const el = dockRef.current;
      if (!el) return;
      const covered = [...document.querySelectorAll('[aria-modal="true"], .cs2--page')].some((e) => e.getClientRects().length > 0 && (e.matches('[aria-modal="true"]') || window.innerWidth < 640));
      if (covered) el.setAttribute("data-hidden", "");
      else el.removeAttribute("data-hidden");
    };
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class", "hidden", "aria-modal"] });
    window.addEventListener("resize", sync);
    return () => { mo.disconnect(); window.removeEventListener("resize", sync); };
  }, [path]);
  if (path.startsWith("/admin")) return null;
  return (
    <>
      <div ref={dockRef} className="hv2-tokens hv2-dock">
        <nav className="hv2-tabbar" aria-label={en ? "Main" : "주요 메뉴"}>
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} className="hv2-tab" aria-current={isOn(path, t.href) ? "page" : undefined} aria-label={en ? t.en : t.ko} title={en ? t.en : t.ko}>
              {t.img ? <Image src={t.img} alt="" width={96} height={96} className="hv2-tab__ch" /> : <LuHouse aria-hidden />}
            </Link>
          ))}
        </nav>
        <Link href="/me" className="hv2-me" aria-label={en ? "My page: settings and my records" : "마이페이지: 설정과 내 기록"} aria-current={meOn ? "page" : undefined} data-on={meOn || undefined}>
          <Image src="/images/brand/baramong-detective.png" alt="" width={96} height={114} />
        </Link>
      </div>
    </>
  );
}
