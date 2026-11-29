/** 홈 Suspense fallback: 실제 카드와 같은 크기의 자리표시자라 로딩이 끝나도 레이아웃이 밀리지 않음 */
const bar = "rounded bg-line/70 motion-safe:animate-pulse";

export function AccountLinkSkeleton() {
  return <span aria-hidden className="inline-block h-[34px] w-24 animate-pulse rounded-full bg-line/70" />;
}

export function ReelCasesSkeleton() {
  return (
    <section aria-hidden="true" className="mb-8">
      <div className="mb-3 flex items-center justify-between"><div className={`${bar} h-5 w-28`} /><div className={`${bar} h-3 w-16`} /></div>
      <div className="-mx-6 flex gap-3 overflow-hidden px-6 pb-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="min-h-[19rem] w-[190px] shrink-0 rounded-xl border border-line bg-surface p-3">
            <div className="mx-1 mt-3 mb-4 rounded-sm bg-[#eee6d5] p-1.5 pb-4 shadow-[0_3px_12px_rgba(0,0,0,0.28)]">
              <div className={`${bar} aspect-[4/3] w-full`} />
            </div>
            <div className={`${bar} h-4 w-11`} />
            <div className={`${bar} mt-2 h-4 w-4/5`} />
            <div className={`${bar} mt-2 h-3 w-3/5`} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function DidYouKnowSkeleton() {
  return (
    <div aria-hidden className="mb-6 h-[9.5rem] rounded-xl border border-line bg-surface px-4 py-3 sm:px-5">
      <div className={`${bar} h-3 w-24`} />
      <div className={`${bar} mt-3 h-5 w-1/2`} />
      <div className={`${bar} mt-3 h-3 w-full`} />
      <div className={`${bar} mt-2 h-3 w-3/4`} />
    </div>
  );
}
