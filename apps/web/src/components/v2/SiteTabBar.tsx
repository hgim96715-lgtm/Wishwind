"use client";

import Link from "@/i18n/Link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LuFileSearch, LuHistory, LuHouse, LuNewspaper, LuSprout } from "react-icons/lu";
import { stripLocale } from "@/i18n/config";
import { useT } from "@/i18n/client";

const TABS = [
  { href: "/", ko: "홈", en: "Home", icon: LuHouse },
  { href: "/cases", ko: "기록실", en: "Cases", icon: LuFileSearch },
  { href: "/missing", ko: "정원", en: "Garden", icon: LuSprout },
  { href: "/changes", ko: "변화", en: "Changes", icon: LuHistory },
  { href: "/briefing", ko: "브리핑", en: "Briefing", icon: LuNewspaper },
] as const;

const isOn = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

/**
 * 휴대폰 하단 유리 탭바 (모든 페이지 공통, 관리실 제외).
 * 아래로 읽을 때는 숨고 위로 올리면 다시 나타남. 화면 아래 안전 영역만큼 띄움
 */
export function SiteTabBar() {
  const path = stripLocale(usePathname());
  const { locale } = useT();
  const en = locale === "en";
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
  if (path.startsWith("/admin")) return null;
  return (
    <nav className="hv2-tokens hv2-tabbar" data-hidden={hidden || undefined} aria-label={en ? "Main" : "주요 메뉴"}>
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className="hv2-tab" aria-current={isOn(path, t.href) ? "page" : undefined}>
          <t.icon aria-hidden />{en ? t.en : t.ko}
        </Link>
      ))}
    </nav>
  );
}
