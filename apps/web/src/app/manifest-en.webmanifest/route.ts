import { buildManifest } from "@/lib/manifest";

export const dynamic = "force-static";

export function GET() {
  return new Response(JSON.stringify(buildManifest("en")), {
    headers: { "content-type": "application/manifest+json; charset=utf-8" },
  });
}
