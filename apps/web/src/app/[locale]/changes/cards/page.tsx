import { Suspense } from "react";
import Link from "@/i18n/Link";
import { LuArrowLeft } from "react-icons/lu";
import { PageShell, SectionHead } from "@/components/v2/PageShell";
import { publishedStories } from "@/lib/card-stories";
import { getT } from "@/i18n/server";
import { StoryBrowser } from "./StoryBrowser";

export default async function AllStoriesPage() {
  const { locale } = await getT();
  const en = locale === "en";
  return (
    <PageShell room="changes">
      <section className="pv2-section">
        <Link href="/changes#card-stories" className="hv2-chip w-fit">
          <LuArrowLeft aria-hidden className="size-4" />
          {en ? "Back" : "돌아가기"}
        </Link>
        <SectionHead id="all-stories-title" eyebrow="Card Stories" title={en ? "All card stories" : "카드뉴스 전체"} sub={en ? "Search and open any story." : "제목이나 내용으로 찾아서 열어 보세요."} />
        <Suspense fallback={<p className="mt-6 text-sm">{en ? "Loading…" : "불러오는 중…"}</p>}>
          <List en={en} />
        </Suspense>
      </section>
    </PageShell>
  );
}

async function List({ en }: { en: boolean }) {
  const stories = await publishedStories(en ? "en" : undefined);
  return <StoryBrowser en={en} items={stories.map((s) => ({ id: s.id, title: s.title, summary: s.summary, count: s.slides.length }))} />;
}
