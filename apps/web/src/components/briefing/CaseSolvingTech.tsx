import { connection } from "next/server";
import { TechCorkBoard } from "@/components/briefing/TechCorkBoard";
import { INVESTIGATION_TECHNIQUES } from "@/lib/briefing/techniques";
import { getCase } from "@/lib/cases/api";
import { getLocale } from "@/i18n/server";

/** 사건을 푸는 기술: 기술 칩 6개와 설명 카드 1장. 처음에는 오늘 날짜로 돌아가며 한 기술이 선택됨 */
/** 철자 수정 전(dunlevy) slug로 이미 공개된 사건도 칩에 연결되도록 함 */
const LEGACY_SLUGS: Record<string, string> = {
  "jacqueline-dunleavy-murder": "jacqueline-dunlevy-murder",
};

export async function CaseSolvingTech() {
  await connection();
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const initial = (kst.getUTCFullYear() * 365 + kst.getUTCMonth() * 30 + kst.getUTCDate()) % INVESTIGATION_TECHNIQUES.length;

  // 공개된 사건만 칩으로 보이도록 slug로 직접 조회함 (목록 take 제한·정렬과 무관하게 찾음, 실패하면 해당 칩만 생략)
  const titles: Record<string, string> = {};
  const locale = await getLocale();
  const slugs = [...new Set(INVESTIGATION_TECHNIQUES.flatMap((t) => t.caseSlugs))];
  for (const [slug, legacy] of Object.entries(LEGACY_SLUGS)) if (slugs.includes(slug)) slugs.push(legacy);
  await Promise.all(
    slugs.map(async (slug) => {
      try {
        const c = await getCase(slug, locale);
        if (c) titles[slug] = c.title;
      } catch {}
    }),
  );

  const techs = INVESTIGATION_TECHNIQUES.map((t) => ({
    ...t,
    caseSlugs: t.caseSlugs.map((slug) => {
      const legacy = LEGACY_SLUGS[slug];
      return !titles[slug] && legacy && titles[legacy] ? legacy : slug;
    }),
  }));

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <span className="font-mono text-[0.6875rem] uppercase tracking-[0.2em] text-subtle">How Cases Get Solved</span>
        <span className="text-subtle">·</span>
        <span className="font-semibold text-sm">사건을 푸는 기술</span>
      </div>
      <TechCorkBoard techs={techs} initial={initial} titles={titles} />
    </div>
  );
}
