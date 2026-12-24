import { cookies } from "next/headers";
import { ADMIN_HINT_COOKIE, NO_ANALYTICS_COOKIE } from "@/lib/admin/session";
import { API_URL } from "@/lib/cases/api";

/** 관리실과 내부 경로는 방문으로 세지 않음 */
const SKIP_PATH = /^(\/en)?\/(admin|api|_next)(\/|$)/;

/**
 * 페이지 조회 기록. IP·브라우저 정보는 API로 넘겨 해시만 만들고 원문은 저장하지 않음.
 * 기록 실패는 사용자에게 영향을 주지 않도록 항상 204로 답함
 */
export async function POST(request: Request) {
  // 이 기기 제외 설정이 켜져 있거나, 관리자로 로그인한 브라우저면 공개 페이지를 봐도 세지 않는다.
  const jar = await cookies();
  if (jar.get(NO_ANALYTICS_COOKIE)?.value === "1" || jar.get(ADMIN_HINT_COOKIE)?.value === "1") {
    return new Response(null, { status: 204 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "";
  const ua = request.headers.get("user-agent") ?? "";
  const host = (request.headers.get("host") ?? "").replace(/:\d+$/, "").replace(/^www\./, "");
  if (/^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(host)) return new Response(null, { status: 204 });
  const raw = (await request.text()).slice(0, 2000);
  const sent = ((): { path?: unknown } => { try { return JSON.parse(raw) as { path?: unknown }; } catch { return {}; } })();
  if (typeof sent.path === "string" && SKIP_PATH.test(sent.path)) return new Response(null, { status: 204 });
  try {
    const response = await fetch(`${API_URL}/analytics/pageview`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-visitor-ip": ip,
        "x-visitor-ua": ua.slice(0, 500),
        "x-site-host": host,
        "x-visitor-country": /^[A-Z]{2}$/.test(request.headers.get("x-vercel-ip-country") ?? "") ? request.headers.get("x-vercel-ip-country")! : "",
      },
      body: raw,
      cache: "no-store",
    });
    if (!response.ok) console.error(`[pageview] 기록 API 응답 오류: ${response.status}`);
  } catch {
    console.error("[pageview] 기록 API에 연결하지 못함");
  }
  return new Response(null, { status: 204 });
}
