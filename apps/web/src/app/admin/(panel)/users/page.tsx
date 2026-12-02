
import { LinkArrow } from "@/components/common/LinkArrow";
import type { Metadata } from "next";
import Link from "next/link";

import { Suspense } from "react";
import { Card, ErrorBox, PageTitle, Skeleton } from "@/components/admin/ui";
import { adminGet, AdminApiError } from "@/lib/admin/session";

export const metadata: Metadata = { title: "사용자 관리" };
type Result = { items: { id: string; nickname: string | null; createdAt: string; lastLoginAt: string; accounts: { provider: "NAVER" | "GOOGLE" | "APPLE" }[] }[]; total: number; page: number };
const names = { NAVER: "네이버", GOOGLE: "Google", APPLE: "Apple" } as const;
const date = (value: string) => new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Seoul" }).format(new Date(value));

export default function UsersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <><PageTitle title="사용자 관리" description="사용자별 로그인 수단과 마지막 로그인 시각을 확인합니다." /><Suspense fallback={<Skeleton />}>{searchParams.then(sp => <Users page={typeof sp.page === "string" && /^\d{1,5}$/.test(sp.page) ? Math.max(1, Math.min(10000, Number(sp.page))) : 1} />)}</Suspense></>;
}
async function Users({ page }: { page: number }) {
  let data: Result;
  try { data = await adminGet<Result>(`/users?page=${page}`); }
  catch (error) { if (error instanceof AdminApiError) return <ErrorBox message={error.message} />; throw error; }
  return <div className="space-y-4"><div className="rounded-xl border border-line bg-surface p-5"><p className="text-sm font-semibold text-muted">전체 사용자</p><p className="mt-2 text-3xl font-bold tabular-nums">{data.total.toLocaleString("ko-KR")}<span className="ml-1 text-sm font-medium text-muted">명</span></p><p className="mt-2 text-xs text-muted">최근 로그인은 인증 시각 기준이며 현재 접속 중이라는 뜻은 아닙니다.</p></div>
    <ul className="space-y-3">{data.items.map(user => <li key={user.id}><Card><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{user.nickname || "닉네임 미설정"}</p><p className="mt-1 break-all text-xs text-subtle">사용자 ID · {user.id}</p><p className="mt-2 text-sm text-muted">연결된 로그인 · {user.accounts.map(account => names[account.provider]).join(" · ") || "없음"}</p></div><div className="text-sm text-muted"><p>최근 로그인 · {date(user.lastLoginAt)}</p><p className="mt-1 text-xs">가입 · {date(user.createdAt)}</p></div></div></Card></li>)}</ul>
    {!data.items.length && <p className="text-sm text-muted">표시할 사용자가 없습니다.</p>}
    <nav aria-label="페이지 이동" className="flex gap-4 text-sm">{page > 1 && <Link href={`/admin/users?page=${page - 1}`}><LinkArrow direction="left" /> 이전</Link>}{page * 30 < data.total && <Link href={`/admin/users?page=${page + 1}`}>다음 <LinkArrow /></Link>}</nav>
  </div>;
}
