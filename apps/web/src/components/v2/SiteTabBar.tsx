"use client";

import Image from "next/image";
import Link from "@/i18n/Link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LuHouse } from "react-icons/lu";
import { stripLocale } from "@/i18n/config";
import { useT } from "@/i18n/client";
import { MobileDrawer } from "@/components/home/HomeContent";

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
 * 오른쪽에 떨어진 원형 MY(누르면 다크 모드·글자 크기·내 기록·도움).
 * 아래로 읽을 때는 숨고 위로 올리면 다시 나타남
 */
export function SiteTabBar({ accountLink }: { accountLink?: React.ReactNode }) {
  const path = stripLocale(usePathname());
  const { locale } = useT();
  const en = locale === "en";
  const [hidden, setHidden] = useState(false);
  const [my, setMy] = useState(false);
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
  if (path.startsWith("/admin")) return null;
  const meOn = path === "/me" || path === "/login";
  return (
    <>
      <div className="hv2-tokens hv2-dock" data-hidden={hidden || undefined}>
        <nav className="hv2-tabbar" aria-label={en ? "Main" : "주요 메뉴"}>
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} className="hv2-tab" aria-current={isOn(path, t.href) ? "page" : undefined} aria-label={en ? t.en : t.ko} title={en ? t.en : t.ko}>
              {t.img ? <Image src={t.img} alt="" width={96} height={96} className="hv2-tab__ch" /> : <LuHouse aria-hidden />}
            </Link>
          ))}
        </nav>
        <button type="button" className="hv2-me" aria-label={en ? "My: settings and my records" : "마이: 설정과 내 기록"} aria-haspopup="dialog" aria-expanded={my} data-on={meOn || my || undefined} onClick={() => setMy(true)}>
          <Image src="/images/brand/baramong-detective.png" alt="" width={96} height={114} />
          <span className="hv2-me__l" aria-hidden>MY</span>
        </button>
      </div>
      <MobileDrawer open={my} onClose={() => setMy(false)} accountLink={accountLink} mode="my" />
    </>
  );
}
