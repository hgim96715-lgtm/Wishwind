import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, ErrorBox, PageTitle, SectionLabel, Skeleton } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";

export const metadata: Metadata = { title: "DB 관리실" };

type Table = { name: string; group: string; label: string; description: string; href: string | null; retired: boolean; rows: number; bytes: number };
type Migration = { name: string; finishedAt: string | null; startedAt: string };
type Data = { database: { name: string; bytes: number; version: string }; tables: Table[]; missingFromCatalog: string[]; migrations: Migration[] };

const GROUPS = ["사건 기록", "번역", "참여·의견", "실종자", "운영·소통", "채널·콘텐츠", "방문 분석", "계정·보안", "새로 생긴 테이블"];
const size = (b: number) => (b >= 1024 ** 2 ? `${(b / 1024 ** 2).toFixed(1)}MB` : `${Math.max(1, Math.round(b / 1024))}KB`);
const when = (v: string) => new Date(v).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
const dateOf = (name: string) => { const m = /^(\d{4})(\d{2})(\d{2})/.exec(name); return m ? `${m[1]}.${m[2]}.${m[3]}` : ""; };

export default function AdminDatabasePage() {
  return <><PageTitle title="DB 관리실" description="어떤 테이블이 있고, 무엇을 담고, 몇 건이 쌓였는지 한눈에 봅니다. 데이터를 직접 고치지는 않고 보기만 합니다." /><Suspense fallback={<Skeleton />}><Body /></Suspense></>;
}

async function Body() {
  let d: Data;
  try { d = await adminGet<Data>("/database"); }
  catch (error) { if (error instanceof AdminApiError) return <ErrorBox message={error.message} />; throw error; }
  const failed = d.migrations.filter((m) => !m.finishedAt);
  return <div className="space-y-6">
    <Card>
      <p className="text-sm">데이터베이스 <b>{d.database.name}</b> · PostgreSQL {d.database.version} · 전체 {size(d.database.bytes)} · 테이블 {d.tables.length}개</p>
      <p className="mt-1 text-xs text-muted">운영 DB는 Railway에서 관리합니다. 백업·용량·접속 정보는 Railway 대시보드에서 확인하세요.</p>
      <p className="mt-1 text-xs text-muted">건수는 지금 센 실제 값입니다. 새로고침하면 다시 셉니다.</p>
      {failed.length > 0 && <p className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">끝나지 않은 마이그레이션이 있습니다: {failed.map((m) => m.name).join(", ")}</p>}
      {d.missingFromCatalog.length > 0 && <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">설명이 없는 새 테이블: {d.missingFromCatalog.join(", ")}. <code>database-catalog.ts</code>에 적어 두면 여기에 설명이 나옵니다.</p>}
    </Card>

    {GROUPS.map((g) => {
      const rows = d.tables.filter((t) => t.group === g);
      if (!rows.length) return null;
      return <section key={g}>
        <SectionLabel>{g} · {rows.length}개</SectionLabel>
        <Card className="mt-2">
          <ul className="divide-y divide-line">
            {rows.map((t) => <li key={t.name} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
              <div className="min-w-0 flex-1 basis-64">
                <p className="text-sm font-semibold">{t.label}{t.retired && <span className="ml-2 rounded border border-line px-1.5 py-0.5 text-[11px] font-normal text-subtle">지금은 안 씀</span>} <code className="ml-1 text-xs font-normal text-subtle">{t.name}</code></p>
                <p className="mt-0.5 text-xs leading-5 text-muted">{t.description}</p>
              </div>
              <div className="flex items-baseline gap-4 text-sm tabular-nums">
                <span><b>{t.rows.toLocaleString("ko-KR")}</b>건</span>
                <span className="text-xs text-subtle">{size(t.bytes)}</span>
                {t.href && <Link href={t.href} className="text-xs text-jade-ink no-underline hover:underline">관리 화면</Link>}
              </div>
            </li>)}
          </ul>
        </Card>
      </section>;
    })}

    <section>
      <SectionLabel>DB 구조가 바뀐 기록 · 최근 {d.migrations.length}건</SectionLabel>
      <Card className="mt-2">
        <p className="mb-3 text-xs text-muted">테이블이나 칸을 추가·변경한 마이그레이션입니다. 위쪽이 가장 최근입니다. 운영 DB에는 배포할 때 적용됩니다.</p>
        <ul className="divide-y divide-line">
          {d.migrations.map((m) => <li key={m.name} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2 text-sm">
            <span className="min-w-0 break-all"><span className="mr-2 text-xs text-subtle tabular-nums">{dateOf(m.name)}</span>{m.name.replace(/^\d+_/, "")}</span>
            <span className={`text-xs ${m.finishedAt ? "text-muted" : "font-semibold text-red-700"}`}>{m.finishedAt ? `적용 ${when(m.finishedAt)}` : "적용 안 됨"}</span>
          </li>)}
        </ul>
      </Card>
    </section>
  </div>;
}
