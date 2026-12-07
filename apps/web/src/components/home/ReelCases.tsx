import { HomeFailureReporter } from "@/components/home/HomeConnectionNotice";
import { preload } from "react-dom";
import { getReelCases } from "@/lib/cases/api";
import { ReelCasesDisplay } from "@/components/home/ReelCasesDisplay";
import { getLocale } from "@/i18n/server";

/** 릴스를 보고 프로필 링크로 들어온 사람이 방금 본 사건을 바로 열 수 있게 함 (관리실 '인스타 성과'에 사건 주소를 적은 릴스 기준, 최대 6건). 많아지면 옆으로 넘김 */
export async function ReelCases({ titleId }: { titleId?: string } = {}) {
  let items: Awaited<ReturnType<typeof getReelCases>> = [];
  try {
    items = await getReelCases(false, await getLocale());
  } catch {
    return <>{!titleId && <HomeFailureReporter id="videos" failed />}<ReelCasesDisplay items={[]} titleId={titleId} /></>;
  }
  if (items.length === 0) return <ReelCasesDisplay items={[]} titleId={titleId} />;

  // 첫 카드의 이미지는 목록이 스트리밍되는 즉시 브라우저에 알려 요청을 앞당긴다.
  if (items[0].thumbnailUrl) preload(items[0].thumbnailUrl, { as: "image", fetchPriority: "high" });

  return <ReelCasesDisplay items={items} titleId={titleId} />;
}
