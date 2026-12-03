import { API_URL } from "@/lib/cases/api";

export async function GET(_request: Request, { params }: RouteContext<"/api/card-stories/[id]/images/[index]">) {
  const { id, index } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[0-5]$/.test(index)) return new Response(null, { status: 404 });
  try {
    const response = await fetch(`${API_URL}/card-stories/${id}/images/${index}`, { cache: "no-store" });
    if (!response.ok || !response.body) return new Response(null, { status: response.status });
    return new Response(response.body, { headers: { "Content-Type": "image/webp", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response(null, { status: 503 }); }
}
