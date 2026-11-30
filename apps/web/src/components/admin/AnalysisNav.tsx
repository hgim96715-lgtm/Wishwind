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
    <nav aria-label="성과 분석 메뉴" className="mb-6 flex flex-wrap gap-2 border-b border-line pb-4">
      {PAGES.map((page) => (
        <Link key={page.key} href={page.href} aria-current={page.key === current ? "page" : undefined}
          className={`rounded-full border px-3 py-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm ${page.key === current ? "border-jade-ink bg-jade/15 text-jade-ink" : "border-line bg-surface text-muted hover:border-jade-ink hover:text-foreground"}`}>
          {page.label}
        </Link>
      ))}
    </nav>
  );
}
