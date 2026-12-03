import Link from "next/link";
import { Suspense } from "react";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { AdminCardStory } from "@/lib/card-stories";
import { ErrorBox, PageTitle, Skeleton } from "@/components/admin/ui";

export default function StoriesAdminPage() {
  return <><PageTitle title="바라몽 이야기" description="카드뉴스의 이미지, 글과 출처를 관리합니다. 초안은 공개되지 않습니다." /><Link href="/admin/card-stories/new" className="mb-6 inline-block rounded-lg bg-jade-deep px-4 py-2 text-sm font-semibold text-white">새 카드뉴스 만들기</Link><Suspense fallback={<Skeleton />}><StoryList /></Suspense></>;
}
async function StoryList() {
  let stories: AdminCardStory[];
  try { stories = await adminGet<AdminCardStory[]>("/card-stories"); } catch (e) { if (e instanceof AdminApiError) return <ErrorBox message={e.message} />; throw e; }
  if (!stories.length) return <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">아직 등록된 카드뉴스가 없습니다.</p>;
  return <ul className="divide-y divide-line rounded-xl border border-line bg-surface">{stories.map(story => <li key={story.id} className="p-4"><Link href={`/admin/card-stories/${story.id}`} className="block"><span className="text-xs text-muted">{story.isPublished ? "공개 중" : "초안"} · {story.slides.length}장</span><p className="mt-1 font-semibold">{story.title}</p></Link></li>)}</ul>;
}
