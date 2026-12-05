import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { MissingPictureBook } from "@/components/missing/MissingPictureBook";
import { getMissing } from "@/lib/missing/api";
import { formatMissingDate } from "@/lib/missing/regions";
import { displayName } from "@/lib/og/helpers";
import { getT } from "@/i18n/server";
import { localizePath } from "@/i18n/config";

const ROOM_DESCRIPTION = "정원 전시에서 지역별로 실종자의 공개 사진과 마지막 목격 정보를 확인하고 공식 제보처를 찾을 수 있습니다.";

/**
 * 공유 미리보기: 실종자들의 정원 링크는 찾고 있는 분들의 사진·인원 수·QR이 담긴 이미지로,
 * 특정 분의 링크(?person=id, FBI 공개 자료)는 그 분의 사진·이름·제보처가 담긴 이미지로 보임
 */
export async function generateMetadata({ searchParams }: PageProps<"/[locale]/missing">): Promise<Metadata> {
  const raw = (await searchParams).person;
  const person = typeof raw === "string" ? raw : null;
  const { t, locale } = await getT();
  let title = t.garden.title;
  let description = locale === "en" ? t.rooms.missing.meta : ROOM_DESCRIPTION;
  if (person) {
    const data = await getMissing(person).catch(() => null);
    if (data) {
      const place = data.lastSeenPlace ?? data.region;
      const when = data.missingDate ? `${formatMissingDate(data.missingDate)} ` : "";
      title = locale === "en" ? `Help find ${displayName(data.name)}` : `${displayName(data.name)} 님을 찾습니다`;
      description =
        data.source === "SAFE182"
          ? `${when}${place}에서 실종되었습니다. 보셨다면 실종 신고 182(긴급할 때는 112)로 알려 주세요.`
          : `${when}${place}에서 실종되었습니다. 보셨다면 공식 제보 창구(${data.tip.label})에 알려 주세요.`;
    }
  }
  const image = { url: person ? `/api/og/missing?person=${encodeURIComponent(person)}` : "/api/og/missing", width: 1200, height: 630, alt: title };
  return {
    alternates: { canonical: localizePath("/missing", locale), languages: { ko: "/missing", en: "/en/missing", "x-default": "/missing" } },
    title,
    description,
    openGraph: { type: "website", title: `${title} | Wishwind`, description, url: person ? `/missing?person=${encodeURIComponent(person)}` : "/missing", images: [image] },
    twitter: { card: "summary_large_image", title: `${title} | Wishwind`, description, images: [image.url] },
  };
}

export default function MissingPage() {
  return (
    <div className="home-scene flex flex-1 flex-col">
      <main className="relative w-full flex-1">
        <MobileSiteHeader overlay />
        <MissingPictureBook />
        <Suspense fallback={null}><RequestMetadata /></Suspense>
      </main>
    </div>
  );
}

// Person-specific sharing metadata depends on the incoming search parameters.
async function RequestMetadata() {
  await connection();
  return null;
}
