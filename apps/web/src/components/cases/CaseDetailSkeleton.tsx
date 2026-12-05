/** 사건 파일 로딩 자리표시. "use cache"가 없는 파일이라 클라이언트 컴포넌트에서도 가져올 수 있음 */
export function CaseDetailSkeleton() {
  return (
    <div role="status" aria-label="사건 정보를 불러오는 중" className="motion-safe:animate-pulse">
      <div className="flex gap-3"><div className="h-6 w-20 rounded bg-line/70" /><div className="h-6 w-16 rounded bg-line/50" /></div>
      <div className="mt-4 h-10 w-3/4 rounded bg-line/70" />
      <div className="mt-3 h-5 w-1/2 rounded bg-line/50" />
      <div className="mt-5 flex gap-2"><div className="h-10 w-28 rounded-full bg-surface" /><div className="h-10 w-24 rounded-full bg-surface" /></div>
      <div className="mt-6 flex gap-3 overflow-hidden border-b border-line pb-3">{[0, 1, 2].map(i => <div key={i} className="h-8 w-20 shrink-0 rounded bg-line/50" />)}</div>
      <div className="mt-10 h-7 w-24 rounded bg-line/70" />
      <div className="mt-5 h-4 w-full rounded bg-line/50" /><div className="mt-3 h-4 w-4/5 rounded bg-line/50" />
      <div className="mt-6 h-48 rounded-2xl bg-surface" />
    </div>
  );
}
