"use client";

import { LinkArrow } from "@/components/common/LinkArrow";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { LuCalendarDays, LuChartColumn, LuClapperboard, LuClipboardList, LuFolderSearch, LuInbox, LuLayoutDashboard, LuLogOut, LuMenu, LuX, LuMessageSquareHeart, LuNewspaper, LuShieldAlert, LuShieldCheck, LuUserRoundSearch, LuUsers,  } from "react-icons/lu";
import { logout } from "@/app/admin/actions";

const GROUPS = [
  { title: "운영 현황", links: [
    { href: "/admin", label: "한눈에 보기", icon: LuLayoutDashboard },
    { href: "/admin/analytics", label: "성과 분석", icon: LuChartColumn },
    { href: "/admin/growth", label: "운영 목표·기록", icon: LuClipboardList },
    { href: "/admin/instagram/manage", label: "릴스 만들기", icon: LuClapperboard },
    { href: "/admin/weekly", label: "이번 주의 사건 파일", icon: LuCalendarDays },
  ] },
  { title: "콘텐츠 관리", links: [
    { href: "/admin/cases", label: "사건 검토·수정", icon: LuFolderSearch },
    { href: "/admin/missing", label: "실종자분들의 관리", icon: LuUserRoundSearch },
    { href: "/admin/news", label: "새 뉴스 확인", icon: LuNewspaper },
    { href: "/admin/briefing", label: "브리핑 글·공지", icon: LuClipboardList },
    { href: "/admin/card-stories", label: "바라몽 이야기", icon: LuClipboardList },
  ] },
  { title: "소통과 사용자", links: [
    { href: "/admin/inquiries", label: "문의", icon: LuInbox },
    { href: "/admin/feedback", label: "의견", icon: LuMessageSquareHeart },
    { href: "/admin/moderation", label: "부적절한 글", icon: LuShieldAlert },
    { href: "/admin/users", label: "사용자 관리", icon: LuUsers },
  ] },
  { title: "사이트 설정", links: [
    { href: "/admin/privacy", label: "개인정보 처리방침", icon: LuShieldCheck },
  ] },
] as const;

export function AdminNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <aside className="border-b border-line bg-surface/70 md:min-h-screen md:w-56 md:shrink-0 md:border-r md:border-b-0">
      <div className="flex items-center justify-between px-5 py-4 md:block">
        <Link href="/admin" className="block">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-subtle">Case Office</p>
          <p className="text-lg font-semibold">관리실</p>
        </Link>
        <div className="flex items-center gap-3 md:block">
          <Link href="/" className="text-xs text-subtle hover:text-foreground md:mt-1 md:inline-block">사이트 보기 <LinkArrow direction="external" /></Link>
          <button type="button" aria-label={menuOpen ? "관리실 메뉴 닫기" : "관리실 메뉴 열기"} aria-expanded={menuOpen} aria-controls="admin-navigation" onClick={() => setMenuOpen((open) => !open)} className="inline-flex size-11 items-center justify-center rounded-lg border border-line text-foreground md:hidden">{menuOpen ? <LuX aria-hidden className="size-5" /> : <LuMenu aria-hidden className="size-5" />}</button>
        </div>
      </div>
      <nav id="admin-navigation" aria-label="관리실 메뉴" className={`${menuOpen ? "block" : "hidden"} max-h-[70dvh] overflow-y-auto border-t border-line px-3 pb-4 md:block md:max-h-none md:overflow-visible md:border-0`}>
        {GROUPS.map((group) => (
          <div key={group.title} className="pt-3">
            <p className="px-3 pb-1 text-[11px] font-semibold text-subtle">{group.title}</p>
            {group.links.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} onClick={() => setMenuOpen(false)} aria-current={(href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(href + "/")) ? "page" : undefined} className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-muted transition-colors hover:bg-line/50 hover:text-foreground aria-[current=page]:bg-jade/15 aria-[current=page]:font-bold aria-[current=page]:text-jade-ink">
                <Icon aria-hidden className="size-4" />{label}
              </Link>
            ))}
          </div>
        ))}
        <form action={logout} className="md:mt-4">
          <button
            type="submit"
            className="flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm text-subtle hover:text-foreground"
          >
            <LuLogOut aria-hidden className="size-4" />
            로그아웃
          </button>
        </form>
      </nav>
    </aside>
  );
}
