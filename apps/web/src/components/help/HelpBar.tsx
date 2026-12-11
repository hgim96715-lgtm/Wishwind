"use client";

import Link from "@/i18n/Link";
import { usePathname } from "next/navigation";
import { LuHeartHandshake } from "react-icons/lu";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { SiteMenu } from "@/components/home/HomeContent";
import { HomeLangProvider } from "@/components/home/HomeLangContext";
import { LangSwitch } from "@/components/common/LangSwitch";
import { useT } from "@/i18n/client";
import { stripLocale } from "@/i18n/config";

const V2_PAGES = ["/cases", "/briefing", "/reels", "/changes", "/help", "/me", "/login", "/principles", "/privacy", "/contact"];

/** 모든 페이지 위쪽에 늘 보이는 '도움이 필요할 때' 링크 */
export function HelpLink({ className = "" }: { className?: string }) {
  const { t } = useT();
  return (
    <Link
      href="/help"
      className={`inline-flex items-center gap-1.5 rounded-full border border-jade/30 bg-[#fffdf8]/90 px-3 py-1 text-xs font-medium text-jade-ink hover:bg-white ${className}`}
    >
      <LuHeartHandshake aria-hidden className="size-3.5" />
      {t.nav.help}
    </Link>
  );
}

/**
 * 페이지 위 얇은 띠: 화면 밝기 전환 + 도움 링크. 실종자들의 정원은 화면 전체를 쓰는 정원이라 띠 대신 자체 머리말에 링크를 둠.
 * 도움받는 곳 페이지와 관리실, 그리고 방 카드 위에 큰 안내 띠가 있는 홈에서는 숨김
 */
export function HelpBar({ accountLink }: { accountLink?: React.ReactNode }) {
  const pathname = stripLocale(usePathname());
  const hasMobileHeader = pathname === "/cases" || pathname.startsWith("/cases/") || pathname.startsWith("/changes/") || ["/help", "/changes", "/briefing", "/reels", "/me", "/login", "/contact", "/principles", "/privacy"].includes(pathname);
  // 새 틀(홈과 같은 머리말)을 쓰는 방은 자체 머리말이 있음
  if (V2_PAGES.includes(pathname) || pathname.startsWith("/changes/cards/") || pathname.startsWith("/cases/")) return null;
  if (pathname === "/" || pathname === "/weekly" || pathname.startsWith("/missing") || pathname.startsWith("/admin")) return null;
  // 하늘·언덕 풍경으로 시작하는 방은 띠를 풍경 위에 겹쳐 둠 (띠 뒤로 바탕색이 따로 보이지 않게)
  const onScene = ["/briefing", "/cases", "/reels", "/changes"].includes(pathname) || pathname.startsWith("/changes/");
  return (
    <div className={`mx-auto w-full max-w-5xl items-center justify-end gap-2 px-6 pt-6 ${hasMobileHeader ? "hidden md:flex" : "flex"} ${onScene ? "absolute inset-x-0 top-0 z-30" : ""}`}>
      <HomeLangProvider>
        <LangSwitch />
        {/* 낮·밤은 PC에서만 머리말에, 모바일은 메뉴 안에 */}
        <span className="hidden md:inline-flex"><ThemeToggle /></span>
        <SiteMenu accountLink={accountLink} />
      </HomeLangProvider>
    </div>
  );
}
