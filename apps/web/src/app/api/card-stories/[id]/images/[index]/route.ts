import { API_URL } from "@/lib/cases/api";

/**
 * 카드뉴스 이미지. 주소에 버전(v=글 수정 시각)이 붙으면 내용이 바뀌지 않으므로
 * 브라우저·Vercel CDN에 1년 캐시함 → 새로고침해도 다시 받지 않음 (예전엔 매번 API·DB까지 내려가 버벅였음)
 */
export async function GET(request: Request, { params }: RouteContext<"/api/card-stories/[id]/images/[index]">) {
  const { id, index } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[0-5]$/.test(index)) return new Response(null, { status: 404 });
  const v = new URL(request.url).searchParams.get("v");
  const version = v && /^\d{1,15}$/.test(v) ? v : null;
  try {
    const response = await fetch(`${API_URL}/card-stories/${id}/images/${index}${version ? `?v=${version}` : ""}`, { cache: "no-store" });
    if (!response.ok || !response.body) return new Response(null, { status: response.status });
    const cache = version ? "public, max-age=31536000, s-maxage=31536000, immutable" : "public, max-age=300, s-maxage=300";
    return new Response(response.body, { headers: { "Content-Type": "image/webp", "Cache-Control": cache, "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response(null, { status: 503 }); }
}
