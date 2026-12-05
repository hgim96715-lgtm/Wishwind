/** 홈 Suspense fallback: 실제 카드와 같은 크기의 자리표시자라 로딩이 끝나도 레이아웃이 밀리지 않음 */
const bar = "rounded bg-line/70 motion-safe:animate-pulse";

export function AccountLinkSkeleton() {
  return <span aria-hidden className="inline-block h-[34px] w-24 animate-pulse rounded-full bg-line/70" />;
}

export function ReelCasesSkeleton() {
  return (
    <section aria-hidden="true" className="mb-16 md:mb-24">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div><div className={`${bar} h-8 w-48 md:h-9`} /><div className={`${bar} mt-1.5 h-5 w-64 max-w-full`} /></div>
        <div className={`${bar} h-9 w-32 rounded-full`} />
      </div>
      <div className="-mx-6 flex gap-3 overflow-hidden px-6 pb-2 md:gap-4">
        {[0, 1, 2, 3, 4].map((i) => <div key={i} className={`${bar} aspect-[3/4] w-[11.5rem] shrink-0 rounded-2xl md:w-[13.5rem]`} />)}
      </div>
    </section>
  );
}

export function DidYouKnowSkeleton() {
  return (
    <div aria-hidden className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-0">
      <div className="flex flex-col gap-7 sm:flex-row sm:items-center sm:gap-10 lg:pr-12">
        <div className={`${bar} relative ml-14 mb-6 aspect-[4/5] w-36 shrink-0 rounded-xl sm:mb-0 sm:w-40 lg:w-44`} />
        <div className="w-full"><div className={`${bar} h-4 w-24`} /><div className={`${bar} mt-2 h-7 w-3/4`} /><div className={`${bar} mt-3 h-4 w-full`} /><div className={`${bar} mt-2 h-4 w-3/4`} /><div className={`${bar} mt-4 h-4 w-28`} /></div>
      </div>
      <div className="border-t border-line pt-10 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0"><div className={`${bar} h-4 w-28`} /><div className={`${bar} mt-3 h-12 w-32`} /><div className={`${bar} mt-4 h-6 w-3/4`} /><div className={`${bar} mt-3 h-4 w-full`} /><div className={`${bar} mt-2 h-4 w-3/4`} /></div>
    </div>
  );
}
