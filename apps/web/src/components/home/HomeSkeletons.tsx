/** 홈 Suspense fallback: 실제 카드와 같은 크기의 자리표시자라 로딩이 끝나도 레이아웃이 밀리지 않음 */
const bar = "rounded bg-line/70 motion-safe:animate-pulse";

export function AccountLinkSkeleton() {
  return <span aria-hidden className="inline-block h-[34px] w-24 animate-pulse rounded-full bg-line/70" />;
}

export function ReelCasesSkeleton() {
  return (
    <section aria-hidden="true" className="mb-16 md:mb-24">
      <div className={`${bar} h-8 w-48`} />
      <div className={`${bar} mt-2 mb-5 h-4 w-64`} />
      <div className="-mx-6 flex gap-3 overflow-hidden px-6 pb-2 md:gap-4">
        {[0, 1, 2, 3, 4].map((i) => <div key={i} className={`${bar} aspect-[3/4] w-[11.5rem] shrink-0 rounded-2xl md:w-[13.5rem]`} />)}
      </div>
    </section>
  );
}

export function DidYouKnowSkeleton() {
  return (
    <div aria-hidden className="min-h-[15rem] rounded-2xl border border-line bg-surface px-4 py-3 sm:px-5">
      <div className={`${bar} h-3 w-24`} />
      <div className={`${bar} mt-3 h-5 w-1/2`} />
      <div className={`${bar} mt-3 h-3 w-full`} />
      <div className={`${bar} mt-2 h-3 w-3/4`} />
    </div>
  );
}
