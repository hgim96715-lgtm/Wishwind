import { answer, route, type Intent } from "@/lib/baramong/answer";

const INTENTS = new Set<Intent>(["hello", "today", "stats", "recent", "unsolved", "missing", "report", "help", "care", "briefing", "ask"]);

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { q?: unknown; intent?: unknown; lang?: unknown } | null;
  const locale = body?.lang === "en" ? "en" : "ko";
  const q = typeof body?.q === "string" ? body.q.slice(0, 120) : "";
  const asked = typeof body?.intent === "string" && INTENTS.has(body.intent as Intent) ? (body.intent as Intent) : null;
  const picked = asked ? { intent: asked } : route(q);
  try {
    return Response.json(await answer(picked.intent, locale, "filters" in picked ? picked.filters : undefined));
  } catch {
    return Response.json({ text: locale === "en" ? "I couldn't reach the archive just now. Try again in a moment?" : "지금은 기록실에 닿지 못했어요. 잠시 뒤에 다시 물어봐 줄래요?" });
  }
}
