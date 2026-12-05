import { SITE_URL } from "@/lib/site";
import { ImageResponse } from "next/og";
import { ApiUnavailableError, getCase } from "@/lib/cases/api";
import { COUNTRY_LABEL, caseStamp, formatCaseDate } from "@/lib/cases/labels";
import type { CaseDetail } from "@/lib/cases/types";
import { getMissing } from "@/lib/missing/api";
import { formatMissingDate } from "@/lib/missing/regions";
import { loadBaramong, loadBrand } from "@/lib/og/brand";
import { CaseFlyer, MissingFlyer, type CaseFlyerData, type MissingFlyerData } from "@/lib/og/flyer-layouts";
import { clip, clipAtBoundary, flyerFonts, imageDataUrl, qrDataUrl } from "@/lib/og/helpers";

/**
 * 인스타그램 스토리용 전단지 (1080×1920 PNG). /api/flyer/post/[slug]는 피드 게시물용 (1080×1350).
 * - 사건: 상태 도장, 제목, 요약, 함께 생각해 볼 질문, 사이트 QR (피해자 사진은 넣지 않음)
 * - 실종자: FBI 공개 자료만 (사진·인상착의·실종 지역·제보처). 국내 안전Dream 자료는 이용 조건 확인 전까지 만들지 않음
 */
const W = 1080;
const H = 1920;

type Brand = Awaited<ReturnType<typeof loadBrand>>;

type Ctx = RouteContext<"/api/flyer/[type]/[key]">;

export async function GET(request: Request, ctx: Ctx) {
  const { type, key } = await ctx.params;
  // QR은 공식 주소로 (vercel.app에서 만들어도 wishwind.org로 연결)
  const origin = SITE_URL;
  try {
    const brand = await loadBrand(new URL(request.url).origin);
    const assetOrigin = new URL(request.url).origin;
    if (type === "case") return await caseFlyer(key, origin, brand, false, assetOrigin);
    if (type === "post") return await caseFlyer(key, origin, brand, true, assetOrigin);
    if (type === "missing") return await missingFlyer(key, origin, brand, assetOrigin);
    return Response.json({ message: "잘못된 주소입니다" }, { status: 404 });
  } catch (error) {
    if (error instanceof ApiUnavailableError) {
      return Response.json({ message: "API 서버에 연결할 수 없습니다" }, { status: 503 });
    }
    throw error;
  }
}

async function caseFlyer(slug: string, origin: string, brand: Brand, compact = false, assetOrigin = origin) {
  const data = await getCase(slug);
  if (!data || data.unpublished) return Response.json({ message: "사건을 찾을 수 없습니다" }, { status: 404 });
  const stamp = caseStamp(data);
  const question = data.unsolvedQuestions[0]?.question ?? null;
  const [qr, baramong] = await Promise.all([qrDataUrl(`${origin}/cases/${slug}`), loadBaramong(assetOrigin, "case")]);
  // 끝의 괄호(예: '(김길태 사건)')는 줄바꿈이 어색해지지 않게 제목 아래 작은 줄로 뺌
  const paren = data.title.match(/^(.+?)\s*\((.+)\)$/);
  const d: CaseFlyerData = {
    logo: brand.logo,
    baramong,
    qr,
    stampLabel: stamp.label,
    stampColor: stamp.color,
    title: paren ? paren[1] : data.title,
    titleNote: paren ? `(${paren[2]})` : null,
    meta: clip(caseMeta(data), 40),
    summary: clipAtBoundary(data.summary, question ? (compact ? 90 : 120) : 170),
    question: question ? clipAtBoundary(question, 70) : null,
  };
  const say = "같은 일이 다시 일어나지 않도록, 함께 기억해 주세요";
  const sans = ["Wishwind", "사건 파일", d.stampLabel, d.meta, d.summary, "함께 생각해 볼 질문", say, "사건 파일 열기", "Q"].join("");
  const serif = [d.title, d.titleNote ?? "", d.question ?? ""].join("");
  return new ImageResponse(<CaseFlyer d={d} compact={compact} />, {
    width: W,
    height: compact ? 1350 : H,
    fonts: await flyerFonts(sans, serif),
    headers: cacheHeaders,
  });
}

/** '나라 · 발생일 · 장소'. '기타' 나라는 장소 첫 어절(예: 코모로)을 나라 이름으로 씀 */
function caseMeta(data: CaseDetail) {
  const [firstWord, ...restWords] = (data.location ?? "").split(" ");
  const otherCountry = data.country === "OTHER" && restWords.length > 0;
  const countryLabel = otherCountry ? firstWord : data.country === "OTHER" ? null : COUNTRY_LABEL[data.country];
  const place = otherCountry ? restWords.join(" ") : data.location;
  // 한국 사건은 나라 이름을 빼고, 장소는 앞의 두 어절까지만 (예: '전북특별자치도 전주시')
  const shortPlace = place ? place.split(" ").slice(0, 2).join(" ") : null;
  const country = data.country === "KR" ? null : countryLabel?.replace(/^\p{Extended_Pictographic}+\s*|^[\u{1F1E6}-\u{1F1FF}]{2}\s*/u, "");
  return [formatCaseDate(data.occurredAt, data.occurredAtPrecision), country, shortPlace].filter(Boolean).join(", ");
}

async function missingFlyer(id: string, origin: string, brand: Brand, assetOrigin = origin) {
  const data = await getMissing(id);
  if (!data) return Response.json({ message: "실종자 정보를 찾을 수 없습니다" }, { status: 404 });
  if (data.source !== "FBI") {
    return Response.json({ message: "국내 실종자 자료는 아직 전단지로 만들 수 없습니다" }, { status: 403 });
  }
  const [qr, baramong, photo] = await Promise.all([
    qrDataUrl(`${origin}/missing?person=${encodeURIComponent(id)}`),
    loadBaramong(assetOrigin, "missing"),
    data.photoUrl ? imageDataUrl(data.photoUrl) : Promise.resolve(null),
  ]);
  const d: MissingFlyerData = {
    logo: brand.logo,
    baramong,
    qr,
    photo,
    name: data.name,
    missingOn: `${formatMissingDate(data.missingDate)} 실종`,
    place: clip(data.lastSeenPlace ?? data.region, 60),
    appearance: data.appearance ? clipAtBoundary(data.appearance, 120) : null,
    tip: data.tip.label,
    source: data.sourceLabel,
  };
  const say = "한 번 더 봐 주세요. 기억이 길을 찾게 도와요";
  const sans = ["Wishwind", "이 분을 찾습니다", d.missingOn, d.place, d.appearance ?? "", "인상착의", "마지막으로 본 곳", d.tip, "보셨다면 공식 창구로 알려 주세요", say, "정원에서 자세히 보기", `자료 출처: ${d.source}`, "공개된 사진이 없어요"].join("");
  return new ImageResponse(<MissingFlyer d={d} />, { width: W, height: H, fonts: await flyerFonts(sans, d.name), headers: cacheHeaders });
}

// 배포에서는 10분 캐시. 로컬 개발에서는 고친 결과가 바로 보이게 캐시하지 않음
const cacheHeaders = {
  "cache-control": process.env.NODE_ENV === "production" ? "public, max-age=600" : "no-store",
};
