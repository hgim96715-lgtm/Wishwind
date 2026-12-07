import { API_URL } from "@/lib/cases/api";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const versioned = new URL(request.url).searchParams.has("v");
  try {
    const res = await fetch(`${API_URL}/cases/${encodeURIComponent(slug)}/audio`, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
    if (!res.ok) return new Response(null, { status: res.status === 404 ? 404 : 502 });
    const bytes = await res.arrayBuffer();
    return new Response(bytes, {
      headers: {
        "content-type": "audio/mpeg",
        "content-length": String(bytes.byteLength),
        "cache-control": versioned ? "public, max-age=31536000, s-maxage=31536000, immutable" : "public, max-age=300",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
