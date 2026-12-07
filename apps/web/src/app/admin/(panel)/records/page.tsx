import Link from "next/link";
import { Suspense } from "react";
import { PageTitle, Skeleton } from "@/components/admin/ui";
import { FollowupAlert, OverviewCards } from "@/components/admin/DashboardRecords";

export default function AdminRecordsPage() {
  return <>
    <PageTitle title="처리 대기·기록" description="확인이 필요한 일과 기록 보관함, 자동 작업을 살펴봅니다." />
    <nav aria-label="상황판 메뉴" className="mb-6 flex flex-wrap gap-2 text-sm font-semibold">
      <Link href="/admin" className="rounded-full border border-line px-4 py-2 hover:border-jade-ink">오늘의 상황판</Link>
      <Link href="/admin/records" aria-current="page" className="rounded-full bg-jade-deep px-4 py-2 text-white">처리 대기·기록</Link>
    </nav>
    <div className="space-y-6">
      <Suspense fallback={<Skeleton />}><FollowupAlert /></Suspense>
      <Suspense fallback={<Skeleton />}><OverviewCards /></Suspense>
    </div>
  </>;
}
