import { getBriefing } from "@/lib/briefing/api";

export async function GET() {
  try {
    const { news } = await getBriefing();
    return Response.json({ news }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ message: "소식을 불러오지 못했음" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
