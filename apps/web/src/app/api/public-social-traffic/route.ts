import { API_URL } from "@/lib/cases/api";

export async function GET() {
  try {
    const upstream = await fetch(`${API_URL}/analytics/public-social`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) throw new Error("Analytics unavailable");
    const data: unknown = await upstream.json();
    return Response.json(data, { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, s-maxage=300, stale-while-revalidate=300" } });
  } catch {
    return Response.json({ error: "통계를 불러오지 못했습니다." }, { status: 503, headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } });
  }
}
