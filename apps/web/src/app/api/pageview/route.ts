import { cookies } from "next/headers";
import { NO_ANALYTICS_COOKIE } from "@/lib/admin/session";
import { API_URL } from "@/lib/cases/api";

/**
 * 페이지 조회 기록. IP·브라우저 정보는 API로 넘겨 해시만 만들고 원문은 저장하지 않음.
 * 기록 실패는 사용자에게 영향을 주지 않도록 항상 204로 답함
 */
export async function POST(request: Request) {
  // 방문 제외 설정은 관리자 로그인 표시와 별개로, 현재 브라우저의 설정만 따른다.
  const jar = await cookies();
  if (jar.get(NO_ANALYTICS_COOKIE)?.value === "1") {
    return new Response(null, { status: 204 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "";
  const ua = request.headers.get("user-agent") ?? "";
  const host = (request.headers.get("host") ?? "").replace(/:\d+$/, "").replace(/^www\./, "");
  if (/^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(host)) return new Response(null, { status: 204 });
  try {
    await fetch(`${API_URL}/analytics/pageview`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-visitor-ip": ip,
        "x-visitor-ua": ua.slice(0, 500),
        "x-site-host": host,
      },
      body: (await request.text()).slice(0, 2000),
      cache: "no-store",
    });
  } catch {
    // API가 꺼져 있어도 무시
  }
  return new Response(null, { status: 204 });
}
