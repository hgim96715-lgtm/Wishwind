
import { LinkArrow } from "@/components/common/LinkArrow";

import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm, Button } from "@/components/admin/ActionForm";
import { Card, ErrorBox, PageTitle, Skeleton } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import { DEFAULT_PRIVACY_POLICY } from "@/lib/privacy/default";
import { savePrivacyPolicy } from "./actions";

export const metadata: Metadata = { title: "개인정보 처리방침" };
type Policy = { content: string | null; updatedAt: string | null };

export default function AdminPrivacyPage() {
  return <><PageTitle title="개인정보 처리방침" description="공개 사이트에 표시되는 내용을 확인하고 수정합니다." /><Suspense fallback={<Skeleton />}><Editor /></Suspense></>;
}
async function Editor() {
  let policy: Policy;
  try { policy = await adminGet<Policy>("/privacy-policy"); }
  catch (error) { if (error instanceof AdminApiError) return <ErrorBox message={error.message} />; throw error; }
  return <Card className="max-w-4xl">
    <p className="mb-4 text-sm text-muted">저장하면 방문자에게 보이는 개인정보 처리방침이 즉시 변경됩니다. 줄바꿈과 웹 주소를 그대로 입력할 수 있습니다.</p>
    {policy.updatedAt && <p className="mb-4 text-xs text-subtle">마지막 수정: {new Date(policy.updatedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}</p>}
    <ActionForm action={savePrivacyPolicy}>
      <label htmlFor="privacy-content" className="block text-sm font-semibold">처리방침 내용</label>
      <textarea id="privacy-content" name="content" required maxLength={30000} rows={28} defaultValue={policy.content ?? DEFAULT_PRIVACY_POLICY} className="admin-input w-full rounded-md border border-line bg-white/60 px-3 py-2 text-sm leading-7 text-foreground" />
      <div className="flex flex-wrap items-center gap-3"><Button tone="primary">변경 내용 저장</Button><a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-sm text-muted underline underline-offset-2">공개 페이지 보기 <LinkArrow direction="external" /></a></div>
    </ActionForm>
  </Card>;
}
