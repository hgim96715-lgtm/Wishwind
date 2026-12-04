import Link from "next/link";
import { LuArrowLeft, LuX } from "react-icons/lu";
import { EscNavigator } from "./EscNavigator";
import { ScrollLock } from "./ScrollLock";

/**
 * 사건 파일 서류철 틀.
 * drawer: 사건 벽 위 가운데에 서류철 한 장으로 열림 (휴대폰은 화면 전체). 서류철 전체가 한 번에 스크롤됨
 * page: 사건 주소를 직접 열었을 때의 보통 페이지
 */
export function CaseSheet({
  mode,
  closeHref,
  title = "",
  children,
}: {
  mode: "drawer" | "page";
  closeHref: string;
  title?: string;
  children: React.ReactNode;
}) {
  const bar = (
    <div className="sticky top-0 z-20 flex h-[3.75rem] items-center gap-3 border-b border-line bg-background/95 px-5 backdrop-blur-md sm:px-10">
      <Link
        href={closeHref}
        scroll={false}
        className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface px-3.5 text-sm font-semibold transition-colors hover:bg-foreground hover:text-background"
      >
        <LuArrowLeft aria-hidden className="size-4" />
        사건 목록
      </Link>
      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-muted">{title}</span>
      {mode === "drawer" && (
        <Link href={closeHref} scroll={false} aria-label="닫기" className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground">
          <LuX aria-hidden className="size-5" />
        </Link>
      )}
    </div>
  );

  if (mode === "page") {
    return (
      <div className="mx-auto w-full max-w-3xl" style={{ "--sheet-top": "3.75rem" } as React.CSSProperties}>
        {bar}
        <div className="px-5 pb-20 pt-8 sm:px-10">{children}</div>
      </div>
    );
  }

  return (
    <div className="home-scene fixed inset-0 z-40 overflow-y-auto overscroll-contain" role="dialog" aria-modal="true" aria-label={title ? `${title} 사건 파일` : "사건 파일"}>
      <ScrollLock />
      <EscNavigator closeHref={closeHref} />
      <Link href={closeHref} scroll={false} aria-label="사건 파일 닫기" className="fixed inset-0 hidden bg-[#2b2218]/45 backdrop-blur-[2px] sm:block" />
      <div
        className="relative mx-auto min-h-full w-full bg-background sm:my-8 sm:min-h-0 sm:w-[min(52rem,92vw)] sm:rounded-3xl sm:shadow-[0_30px_80px_-20px_rgb(0_0_0/0.45)] [&>div:first-child]:sm:rounded-t-3xl"
        style={{ "--sheet-top": "3.75rem" } as React.CSSProperties}
      >
        {bar}
        <div className="px-5 pb-20 pt-8 sm:px-10">{children}</div>
      </div>
    </div>
  );
}
