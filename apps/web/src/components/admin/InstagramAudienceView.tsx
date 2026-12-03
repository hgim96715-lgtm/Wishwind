import { AudiencePie } from "@/components/admin/YoutubeAudienceCharts";
import type { InstagramAudience } from "@/lib/admin/types";

const COLORS = ["#82cdbb", "#e8906f", "#93b6e2", "#d7b363", "#bb9bdb", "#df9ab2", "#9fb86e", "#d1a07a"];
export function InstagramAudienceView({ audience }: { audience: InstagramAudience | null | undefined }) {
  if (!audience || ![...audience.countries, ...audience.ageGroups, ...audience.genders, ...(audience.followStatus ?? [])].length) return null;
  const toSlices = (items: InstagramAudience["countries"]) => items.map((item, index) => ({ id: `${item.label}-${index}`, label: item.label, value: item.percentage, color: COLORS[index % COLORS.length] }));
  return <details className="mt-3 rounded-md border border-line px-3 py-2"><summary className="cursor-pointer text-sm font-medium">시청자 국가·연령·성별 보기</summary><p className="mt-2 text-xs text-muted">이 게시물의 인사이트를 직접 기록한 비율입니다. 제공된 항목만 표시합니다.</p><div className="mt-3 grid gap-3 xl:grid-cols-2"><AudiencePie title="국가" slices={toSlices(audience.countries)} unit="%" /><AudiencePie title="연령대" slices={toSlices(audience.ageGroups)} unit="%" /><AudiencePie title="성별" slices={toSlices(audience.genders)} unit="%" /><AudiencePie title="팔로우 여부" slices={toSlices(audience.followStatus ?? [])} unit="%" /></div><p className="mt-2 text-xs text-muted">도넛은 입력된 항목끼리의 비중이며, 일부 항목만 입력한 경우 전체 분포와 다를 수 있습니다.</p></details>;
}
