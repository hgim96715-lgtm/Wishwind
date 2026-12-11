import { Suspense } from "react";
import Link from "@/i18n/Link";
import { AccountLink } from "@/components/home/AccountLink";
import { LangSwitch } from "@/components/common/LangSwitch";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { SiteMenu } from "@/components/home/HomeContent";

/** 머리말 워드마크용 작은 수채 바람개비 (캐릭터는 히어로에만 둠) */
function PinwheelMark() {
  const blades = ["#d9a08a", "#a9c9b5", "#e9d9a8", "#a9bfd6"];
  return (
    <svg viewBox="-60 -60 120 120" className="hv2-mark" aria-hidden>
      {blades.map((c, i) => (
        <path key={c} transform={`rotate(${i * 90})`} d="M0 0 L0 -54 Q35 -51 39 -15 Z" fill={c} fillOpacity={0.88} />
      ))}
      <circle r="6" className="hv2-mark__cap" />
    </svg>
  );
}

/** 공통 머리말: 왼쪽 바람개비 + WISHWIND, 오른쪽 언어·테마·메뉴 */
export function SiteHeader() {
  return (
    <header className="hv2-head">
      <Link href="/" className="hv2-brand" aria-label="Wishwind 홈으로">
        <PinwheelMark />
        <span className="hv2-brand__word">WISHWIND</span>
      </Link>
      <div className="hv2-head__tools">
        <LangSwitch />
        <ThemeToggle />
        <SiteMenu accountLink={<Suspense fallback={null}><AccountLink /></Suspense>} />
      </div>
    </header>
  );
}
