import { LuArrowLeft, LuX } from "react-icons/lu";
import { CaseSheetClose, CaseSheetEsc } from "./CaseSheetClose";
import { ScrollLock } from "./ScrollLock";
import { StuckWatch } from "./StuckWatch";
import { getT } from "@/i18n/server";
import { v2Fonts } from "@/components/v2/fonts";

/**
 * 사건 파일 서류철 틀.
 * drawer: 사건 벽 위 가운데에 서류철 한 장으로 열림 (휴대폰은 화면 전체). 서류철 전체가 한 번에 스크롤됨
 * page: 사건 주소를 직접 열었을 때의 보통 페이지
 */
export async function CaseSheet({
  mode,
  closeHref,
  title = "",
  titleContent,
  back = false,
  children,
}: {
  mode: "drawer" | "page";
  closeHref: string;
  title?: string;
  titleContent?: React.ReactNode;
  /** 가로채기 경로처럼 뒤로 가기로 닫아야 할 때 */
  back?: boolean;
  children: React.ReactNode;
}) {
  const { t } = await getT();
  const c$ = t.cases;
  // 아이폰 Safari는 상태 막대 자리에 그 위로 스크롤된 내용을 비춰 보이는데, 고정된 막대는 그 아래에 멈춤.
  // 그래서 휴대폰에서 막대가 맨 위에 붙어 있는 동안은 막대 위쪽을 같은 바탕색으로 덮음 (StuckWatch가 data-stuck을 붙임)
  const bar = (
    <>
    <StuckWatch />
    <div data-sheet-bar className="sticky top-0 z-30 flex h-[3.75rem] touch-manipulation items-center gap-3 border-b border-line bg-background px-5 data-[stuck]:max-sm:shadow-[0_-160px_0_0_var(--background)] sm:px-10">
      <CaseSheetClose
        href={closeHref}
        back={back}
        className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-surface px-4 text-sm font-semibold transition-colors hover:bg-foreground hover:text-background"
      >
        <LuArrowLeft aria-hidden className="size-4" />
        {c$.sheetList}
      </CaseSheetClose>
      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-muted">{titleContent ?? title}</span>
      {/* 페이지로 열린 경우(영상·홈 카드 등 다른 방에서 들어옴)에도 닫기를 두고, 누르면 들어온 곳으로 돌아감 */}
      <CaseSheetClose href={closeHref} back={mode === "page" ? true : back} label={t.nav.close} className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground">
          <LuX aria-hidden className="size-5" />
      </CaseSheetClose>
    </div>
    </>
  );

  // 서류철 장식: 위쪽 색인 탭, 클립, 옅은 바람개비 물자국
  const deco = (
    <>
      <span aria-hidden className="cs2-tab">Wishwind · Case File</span>
      <span aria-hidden className="cs2-clip" />
      <svg aria-hidden viewBox="-60 -60 120 120" className="cs2-mark">
        {[0, 90, 180, 270].map((r) => <path key={r} transform={`rotate(${r})`} d="M0 0 L0 -54 Q35 -51 39 -15 Z" />)}
      </svg>
    </>
  );

  if (mode === "page") {
    // 다른 방(영상·홈·브리핑)에서 사건을 눌러 들어온 경우도 사건 기록실의 서류철과 똑같은 모양.
    // 휴대폰에서는 화면 전체를 덮는 고정 판 안에서 스크롤함(아이폰 상태 막대 비침 방지). 넓은 화면은 바탕 위 가운데 서류철
    return (
      <div className={`hv2-tokens cs2 cs2--page ${v2Fonts} max-sm:fixed max-sm:inset-x-0 max-sm:top-0 max-sm:z-[70] max-sm:h-lvh max-sm:overflow-y-auto max-sm:overscroll-contain`}>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-20 bg-[var(--card-solid)] sm:hidden" />
        <div
          className="cs2-paper relative mx-auto min-h-full w-full pb-[env(safe-area-inset-bottom)] sm:mb-10 sm:mt-4 sm:min-h-0 sm:w-[min(52rem,100%)] sm:rounded-3xl [&>[data-sheet-bar]]:sm:rounded-t-3xl"
          style={{ "--sheet-top": "3.75rem" } as React.CSSProperties}
        >
          {deco}
          {bar}
          <div className="relative px-5 pb-20 pt-8 sm:px-10">{children}</div>
        </div>
      </div>
    );
  }

  return (
    <div data-case-sheet className={`hv2-tokens cs2 ${v2Fonts} fixed inset-x-0 top-0 z-[70] h-lvh overflow-y-auto overscroll-contain bg-background sm:bg-transparent`} role="dialog" aria-modal="true" aria-label={title ? c$.sheetLabel(title) : c$.sheetDefault}>
      <ScrollLock />
      <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-20 bg-[var(--card-solid)] sm:hidden" />
      <CaseSheetEsc href={closeHref} back={back} />
      <CaseSheetClose href={closeHref} back={back} label={c$.sheetClose} className="cs2-backdrop fixed inset-0 hidden cursor-default sm:block">{null}</CaseSheetClose>
      <div
        className="cs2-paper relative mx-auto min-h-full w-full bg-background pb-[env(safe-area-inset-bottom)] sm:my-8 sm:min-h-0 sm:w-[min(52rem,92vw)] sm:rounded-3xl sm:shadow-[0_30px_80px_-20px_rgb(0_0_0/0.45)] [&>[data-sheet-bar]]:sm:rounded-t-3xl"
        style={{ "--sheet-top": "3.75rem" } as React.CSSProperties}
      >
        {deco}
        {bar}
        <div className="relative px-5 pb-20 pt-8 sm:px-10">{children}</div>
      </div>
    </div>
  );
}
