import Link from "next/link";

const PAGES = [
  { key: "analytics", href: "/admin/analytics", label: "방문자 분석" },
  { key: "instagram", href: "/admin/instagram", label: "인스타 성과" },
  { key: "reels", href: "/admin/instagram/reels", label: "릴스 분석" },
  { key: "youtube", href: "/admin/youtube", label: "유튜브 성과" },
  { key: "growth", href: "/admin/growth", label: "성장 계획" },
] as const;

export function AnalysisNav({ current }: { current?: (typeof PAGES)[number]["key"] }) {
  return (
    <nav aria-label="성과 분석 메뉴" className="ad-tabs -mx-4 px-4 md:mx-0 md:px-0">
      {PAGES.map((page) => (
        <Link key={page.key} href={page.href} aria-current={page.key === current ? "page" : undefined} className="ad-tab">
          {page.label}
        </Link>
      ))}
    </nav>
  );
}
