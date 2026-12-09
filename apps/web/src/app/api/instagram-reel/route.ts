import { API_URL } from "@/lib/cases/api";

export async function GET() {
  try {
    const response = await fetch(`${API_URL}/cases/reels/latest-video`, { cache: "no-store", signal: AbortSignal.timeout(12_000) });
    if (!response.ok) return Response.json({ available: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
    return Response.json(await response.json(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ available: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
