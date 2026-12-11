
import { LinkArrow } from "@/components/common/LinkArrow";
import type { Metadata } from "next";
import Link from "next/link";

import { Suspense } from "react";
import { ActionForm, Button } from "@/components/admin/ActionForm";
import { Card, ErrorBox, PageTitle, Skeleton } from "@/components/admin/ui";
import { adminGet, AdminApiError } from "@/lib/admin/session";
import { saveMissingVisibility } from "./actions";

export const metadata: Metadata = { title: "실종자분들의 관리" };
type Person = { id: string; name: string; thumbUrl: string | null; source: string; region: string; missingDate: string | null; briefingExcluded: boolean };
type Source = "ALL" | "SAFE182" | "FBI";
type Result = { items: Person[]; total: number; page: number };

export default function AdminMissingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <><PageTitle title="실종자분들의 관리" description="바람 브리핑에 무작위로 소개할 대상의 노출을 관리합니다." /><Suspense fallback={<Skeleton />}>{searchParams.then(sp => <List source={sp.source === "SAFE182" || sp.source === "FBI" ? sp.source : "ALL"} q={typeof sp.q === "string" ? sp.q.slice(0,100) : ""} page={typeof sp.page === "string" && /^\d{1,5}$/.test(sp.page) ? Math.max(1, Math.min(10000, Number(sp.page))) : 1} />)}</Suspense></>;
}
async function List({ q, page, source }: { q: string; page: number; source: Source }) {
  let data: Result;
  try { const params = new URLSearchParams({ q, page: String(page), source }); data = await adminGet<Result>(`/missing?${params}`); }
  catch (error) { if (error instanceof AdminApiError) return <ErrorBox message={error.message} />; throw error; }
  const href = (p: number) => `/admin/missing?${new URLSearchParams({ q, source, page: String(p) })}`;
  return <div className="space-y-5"><Card>
    <p className="text-sm leading-6 text-muted">공개 자료에서 현재 실종 상태인 분만 보입니다. 제외 설정은 바람 브리핑 무작위 소개에만 적용되며 정원의 기록은 유지됩니다.</p>
    <nav aria-label="실종자 자료 출처" className="mt-4 flex flex-wrap gap-2">{([['ALL', '전체'], ['SAFE182', '한국 · 경찰청'], ['FBI', '미국 · FBI']] as const).map(([value, label]) => <Link key={value} href={`/admin/missing?${new URLSearchParams({ q, source: value })}`} aria-current={source === value ? 'page' : undefined} className={`rounded-full border px-4 py-2 text-sm ${source === value ? 'border-jade-ink text-jade-ink' : 'border-line text-muted hover:text-foreground'}`}>{label}</Link>)}</nav>
    <form className="mt-4 flex gap-2" action="/admin/missing"><input type="hidden" name="source" value={source} /><label className="sr-only" htmlFor="missing-search">이름 검색</label><input id="missing-search" name="q" defaultValue={q} maxLength={100} placeholder="이름 검색" className="admin-input min-w-0 flex-1 rounded-md border border-line bg-background px-3 py-2 text-sm" /><button className="rounded-md border border-line px-4 text-sm">검색</button></form>
    <p className="mt-4 text-sm text-muted">검색 결과 <strong className="text-xl tabular-nums text-foreground">{data.total.toLocaleString("ko-KR")}</strong>명 · {page}페이지</p>
  </Card><ul className="space-y-3">{data.items.map(person => <li key={person.id}><Card><div className="flex items-start gap-4"><div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-background text-center text-xs text-muted">{person.thumbUrl ? <img src={person.thumbUrl} alt="" className="h-full w-full object-cover" /> : "이미지 없음"}</div><div className="min-w-0 flex-1"><p className="break-words font-semibold">{person.name}</p><p className="mt-1 text-xs text-muted">{person.region} · {person.source === "SAFE182" ? "한국 · 경찰청" : person.source === "FBI" ? "미국 · FBI" : person.source}{person.missingDate ? ` · ${person.missingDate.slice(0,10)} 실종` : ""}</p><ActionForm action={saveMissingVisibility} className="mt-3"><input type="hidden" name="id" value={person.id} /><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="excluded" defaultChecked={person.briefingExcluded} />바람 브리핑 랜덤 노출 제외</label><Button>저장</Button></ActionForm></div></div></Card></li>)}</ul>{!data.items.length && <p className="text-sm text-muted">해당하는 실종자 정보가 없습니다.</p>}<nav aria-label="페이지 이동" className="flex gap-4 text-sm">{page > 1 && <Link href={href(page-1)}><LinkArrow direction="left" /> 이전</Link>}{page*30 < data.total && <Link href={href(page+1)}>다음 <LinkArrow /></Link>}</nav></div>;
}
