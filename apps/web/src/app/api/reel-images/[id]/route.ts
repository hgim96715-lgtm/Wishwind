import { API_URL } from "@/lib/cases/api";

/** 브라우저에서 API 주소를 노출하지 않고 공개 이미지 전달 */
export async function GET(request: Request, { params }: RouteContext<"/api/reel-images/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return new Response(null, { status: 404 });
  try {
    const validator = request.headers.get("if-none-match");
    const response = await fetch(`${API_URL}/cases/reels/${id}/image`, { cache: "no-store", headers: validator ? { "if-none-match": validator } : {} });
    if (response.status === 304) return new Response(null, { status: 304, headers: { "Cache-Control": "private, max-age=30, must-revalidate", ...(response.headers.get("etag") ? { ETag: response.headers.get("etag")! } : {}) } });
    if (!response.ok || !response.body) return new Response(null, { status: response.status });
    return new Response(response.body, { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=30, must-revalidate", "X-Content-Type-Options": "nosniff", ...(response.headers.get("etag") ? { ETag: response.headers.get("etag")! } : {}) } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
