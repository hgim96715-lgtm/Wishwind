/** 로컬에 없는 베벌리 사건의 전단지는 공개 운영 사이트에서 가져온다. */
export async function GET(_request: Request, { params }: RouteContext<"/api/reel-flyer/[slug]">) {
  const { slug } = await params;
  if (process.env.NODE_ENV !== "development" || slug !== "beverly-lynn-smith-murder") return new Response(null, { status: 404 });
  try {
    const response = await fetch(`https://wishwind.org/api/flyer/case/${slug}`, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
    if (!response.ok || !response.body || !response.headers.get("content-type")?.startsWith("image/png")) return new Response(null, { status: 502 });
    return new Response(response.body, { headers: { "Content-Type": "image/png", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response(null, { status: 503 }); }
}
