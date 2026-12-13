"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  LuCalendarDays, LuChartColumn, LuDatabase, LuClapperboard, LuClipboardList, LuExternalLink, LuFolderSearch, LuInbox,
  LuLayoutDashboard, LuLogOut, LuMenu, LuMessageSquareHeart, LuNewspaper, LuShieldAlert, LuShieldCheck,
  LuSparkles, LuUserRoundSearch, LuUsers, LuX,
} from "react-icons/lu";
import { logout } from "@/app/admin/actions";
import "./admin.css";

/** 관리실 서류 캐비닛: 서랍(묶음)마다 서류(페이지) 색인 */
export const ADMIN_GROUPS = [
  { title: "상황판", links: [
    { href: "/admin", label: "오늘의 상황판", icon: LuLayoutDashboard },
    { href: "/admin/records", label: "처리 대기·기록", icon: LuClipboardList },
    { href: "/admin/analytics", label: "성과 분석", icon: LuChartColumn },
    { href: "/admin/growth", label: "운영 목표·기록", icon: LuClipboardList },
  ] },
  { title: "기록 보관함", links: [
    { href: "/admin/cases", label: "사건 검토·수정", icon: LuFolderSearch },
    { href: "/admin/missing", label: "실종자분들의 관리", icon: LuUserRoundSearch },
    { href: "/admin/news", label: "새 뉴스 확인", icon: LuNewspaper },
    { href: "/admin/briefing", label: "브리핑 글·공지", icon: LuClipboardList },
    { href: "/admin/card-stories", label: "바라몽 이야기", icon: LuSparkles },
    { href: "/admin/weekly", label: "이번 주의 사건 파일", icon: LuCalendarDays },
  ] },
  { title: "채널 작업실", links: [
    { href: "/admin/instagram/manage", label: "게시물 관리", icon: LuClapperboard },
  ] },
  { title: "민원 창구", links: [
    { href: "/admin/inquiries", label: "문의", icon: LuInbox },
    { href: "/admin/feedback", label: "의견", icon: LuMessageSquareHeart },
    { href: "/admin/moderation", label: "부적절한 글", icon: LuShieldAlert },
    { href: "/admin/users", label: "사용자 관리", icon: LuUsers },
  ] },
  { title: "DB 관리실", links: [
    { href: "/admin/database", label: "DB 목록·변경 기록", icon: LuDatabase },
  ] },
  { title: "규정집", links: [
    { href: "/admin/privacy", label: "개인정보 처리방침", icon: LuShieldCheck },
  ] },
] as const;

const isCurrent = (pathname: string, href: string) => (href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(href + "/"));

/** 지금 페이지의 서랍·서류 이름 (위 막대 표시용) */
export function currentAdminPage(pathname: string) {
  for (const g of ADMIN_GROUPS) for (const l of g.links) if (isCurrent(pathname, l.href)) return { group: g.title, label: l.label };
  return { group: "관리실", label: "" };
}

/** 한국 시간 시계 (근무 일지 머리) */
function DutyClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  if (!now) return <span className="block h-4" />;
  const day = now.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", weekday: "short" });
  const time = now.toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return <span className="tabular-nums">{day} · {time}</span>;
}

function Cabinet({ pathname, onPick }: { pathname: string; onPick?: () => void }) {
  return (
    <>
      <div className="flex items-center gap-3 px-5 pb-5 pt-6">
        <Image src="/images/rooms/admin-baramong.webp" alt="" width={96} height={96} unoptimized className="size-14 shrink-0 object-contain drop-shadow-[0_6px_10px_rgb(0_0_0/0.4)]" />
        <div className="min-w-0">
          <Link href="/admin" onClick={onPick} className="block font-display text-xl font-extrabold text-[var(--cabinet-ink)]">관리실</Link>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--cabinet-sub)]"><span className="ad-lamp" aria-hidden />당직 바라몽 근무 중</p>
          <p className="mt-0.5 text-[11px] text-[var(--cabinet-sub)]/80"><DutyClock /></p>
        </div>
      </div>
      <nav aria-label="관리실 메뉴" className="flex-1 space-y-5 px-3 pb-6">
        {ADMIN_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-2"><span className="ad-plate">{group.title}</span></p>
            <ul className="space-y-0.5 pr-2">
              {group.links.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} onClick={onPick} aria-current={isCurrent(pathname, href) ? "page" : undefined} className="ad-index">
                    <Icon aria-hidden className="size-4 shrink-0" />
                    <span className="min-w-0 truncate">{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-[var(--cabinet-line)] px-3 py-3">
        <Link href="/" className="ad-index"><LuExternalLink aria-hidden className="size-4" />사이트 보기</Link>
        <form action={logout}>
          <button type="submit" className="ad-index w-full"><LuLogOut aria-hidden className="size-4" />퇴근하기 (로그아웃)</button>
        </form>
      </div>
    </>
  );
}

export function AdminNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const here = currentAdminPage(pathname);

  // 휴대폰 서랍이 열린 동안 뒤 페이지 스크롤 막기
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement.style;
    const prev = html.overflow;
    html.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => { html.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <>
      {/* 넓은 화면: 왼쪽 서류 캐비닛 */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto bg-[var(--cabinet)] shadow-[inset_1px_0_0_var(--cabinet-line),-8px_0_24px_-18px_rgb(0_0_0/0.6)] md:flex">
        <Cabinet pathname={pathname} />
      </aside>

      {/* 휴대폰: 위 막대 + 서랍 */}
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-[var(--cabinet-line)] bg-[var(--cabinet)] px-4 py-2.5 text-[var(--cabinet-ink)] md:hidden">
        <Image src="/images/rooms/admin-baramong.webp" alt="" width={64} height={64} unoptimized className="size-9 shrink-0 object-contain" />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-[var(--cabinet-sub)]">{here.group}</p>
          <p className="truncate font-display text-base font-extrabold">{here.label || "관리실"}</p>
        </div>
        <button type="button" onClick={() => setOpen(true)} aria-label="관리실 메뉴 열기" aria-expanded={open} className="inline-flex size-11 items-center justify-center rounded-xl border border-[var(--cabinet-line)]">
          <LuMenu aria-hidden className="size-5" />
        </button>
      </header>
      {open && typeof document !== "undefined" && createPortal(
        <div className="ad-vars fixed inset-0 z-[90] md:hidden" role="dialog" aria-modal="true" aria-label="관리실 메뉴">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden />
          {/* 메뉴 단추가 오른쪽 위에 있으니 캐비닛도 오른쪽에서 나옴. 밝은 화면에서도 캐비닛은 늘 어두운 나무색 */}
          <div className="absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col overflow-y-auto overscroll-contain bg-[var(--cabinet)] shadow-2xl">
            <button type="button" onClick={() => setOpen(false)} aria-label="메뉴 닫기" className="absolute right-3 top-3 z-10 inline-flex size-10 items-center justify-center rounded-full text-[var(--cabinet-sub)] hover:text-[var(--cabinet-ink)]">
              <LuX aria-hidden className="size-5" />
            </button>
            <Cabinet pathname={pathname} onPick={() => setOpen(false)} />
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
