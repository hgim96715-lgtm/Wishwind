import Image from "next/image";
import { cookies } from "next/headers";
import { Suspense } from "react";
import Link from "@/i18n/Link";
import { getT } from "@/i18n/server";
import { LangNudge } from "./LangNudge";
import { ADMIN_HINT_COOKIE } from "@/lib/admin/session";

/** 머리말 워드마크용 작은 수채 바람개비 (캐릭터는 히어로에만 둠) */
function PinwheelMark() {
  const blades = ["#d9a08a", "#e9d9a8", "#a9c9b5", "#a9bfd6"];
  return (
    <svg viewBox="-60 -60 120 120" className="hv2-mark" aria-hidden>
      {blades.map((c, i) => (
        <path key={c} transform={`rotate(${i * 90})`} d="M0 0 L-8 -51 L48 -49 Z" fill={c} fillOpacity={0.92} />
      ))}
      <circle r="6" className="hv2-mark__cap" />
    </svg>
  );
}

export async function AdminBack({ className = "hv2-nav__a" }: { className?: string }) {
  if ((await cookies()).get(ADMIN_HINT_COOKIE)?.value !== "1") return null;
  const { t } = await getT();
  return <a href="/admin" className={className}>{t.nav.adminBack}</a>;
}

const NAV = [
  ["/cases", "cases"],
  ["/missing", "missing"],
  ["/changes", "changes"],
  ["/briefing", "briefing"],
  ["/reels", "reels"],
] as const;

/**
 * 공통 머리말: 왼쪽 바람개비 + WISHWIND만. 설정(언어·화면·글자 크기)은 MY 페이지로 옮김.
 * 휴대폰은 아래 독이 길잡이, 넓은 화면은 여기 방 링크 + MY
 */
export async function SiteHeader() {
  const { t, locale } = await getT();
  const en = locale === "en";
  return (
    <header className="hv2-head">
      <Link href="/" className="hv2-brand" aria-label={en ? "Wishwind home" : "Wishwind 홈으로"}>
        <PinwheelMark />
        <span className="hv2-brand__word">WISHWIND</span>
      </Link>
      <nav className="hv2-nav" aria-label={en ? "Main" : "주요 메뉴"}>
        {NAV.map(([href, key]) => (
          <Link key={href} href={href} className="hv2-nav__a">{t.nav[key]}</Link>
        ))}
        <Suspense fallback={null}><AdminBack /></Suspense>
        <Link href="/me" className="hv2-nav__me" aria-label={en ? "My page" : "마이페이지"}>
          <Image src="/images/brand/baramong-detective.png" alt="" width={64} height={76} />
          <span>MY</span>
        </Link>
      </nav>
      <LangNudge />
    </header>
  );
}
