import { randomUUID } from "node:crypto";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { saveCardStory } from "@/app/admin/actions";
import { CardStoryForm } from "@/components/admin/CardStoryForm";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { AdminCardStory } from "@/lib/card-stories";
import { ErrorBox, PageTitle, Skeleton } from "@/components/admin/ui";

export default function StoryEditPage({ params }: PageProps<"/admin/card-stories/[id]">) {
  return <Suspense fallback={<Skeleton />}>{params.then(({ id }) => <Editor id={id} />)}</Suspense>;
}
async function Editor({ id }: { id: string }) {
  const isNew = id === "new";
  if (isNew) await connection();
  if (!isNew && !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  let story: AdminCardStory | undefined;
  if (!isNew) { try { story = await adminGet<AdminCardStory>(`/card-stories/${id}`); } catch (e) { if (e instanceof AdminApiError) return <ErrorBox message={e.message} />; throw e; } }
  return <><PageTitle title={isNew ? "새 카드뉴스" : "카드뉴스 수정"} description="이미지와 글, 출처를 확인한 후 공개할 수 있습니다." /><CardStoryForm action={saveCardStory.bind(null, isNew ? randomUUID() : id)} initial={story} /></>;
}
