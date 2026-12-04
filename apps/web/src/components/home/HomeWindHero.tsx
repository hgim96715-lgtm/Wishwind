import { getCases } from "@/lib/cases/api";
import { HomeWindField, type WindCase } from "@/components/home/HomeWindField";

/** 첫 화면 언덕. 공개된 사건마다 바람개비 하나. 불러오지 못하면 장식용 바람개비만 돎 */
export async function HomeWindHero() {
  let items: WindCase[] = [];
  try {
    items = (await getCases()).items.map((c) => ({ slug: c.slug, title: c.title }));
  } catch {
    items = [];
  }
  return <HomeWindField items={items} />;
}
