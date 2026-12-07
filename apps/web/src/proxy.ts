import { NextResponse, type NextRequest } from "next/server";

/**
 * 언어 주소: 한국어는 접두어 없이(/cases), 영어는 /en(/en/cases).
 * 실제 페이지는 app/[locale] 아래에 있으므로, 접두어 없는 주소는 /ko로 몰래 바꿔(rewrite) 보여 줌.
 * /ko/…로 직접 들어오면 접두어 없는 주소로 보내 같은 페이지가 두 주소로 나뉘지 않게 함
 */
/**
 * 방문 분석용: 브라우저가 이 페이지를 어떻게 열었는지(Sec-Fetch-Site)를 Server-Timing에 실어 돌려줌.
 * 쿠키 없이 페이지 스크립트가 performance 항목으로 읽음. none = 주소 입력·즐겨찾기·다른 앱에서 연 링크, cross-site = 다른 사이트 링크
 */
function withNav<T extends NextResponse>(request: NextRequest, response: T) {
  const site = request.headers.get("sec-fetch-site");
  if (request.headers.get("sec-fetch-dest") === "document" && site && /^[a-z-]{1,20}$/.test(site)) {
    response.headers.append("Server-Timing", `nav;desc="${site}"`);
  }
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/ko" || pathname.startsWith("/ko/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }
  if (pathname === "/en" || pathname.startsWith("/en/")) return withNav(request, NextResponse.next());
  const url = request.nextUrl.clone();
  url.pathname = `/ko${pathname === "/" ? "" : pathname}`;
  return withNav(request, NextResponse.rewrite(url));
}

export const config = {
  // 관리실·API·짧은 주소(fb·ig…)·개발 도구·정적 파일은 언어와 상관없음
  matcher: ["/((?!api|admin|_next|dev/viewer|fb|ig|threads|yt|robots\\.txt|sitemap\\.xml|favicon\\.ico|icon\\.png|apple-icon\\.png|images/|.*\\.[a-z0-9]+$).*)"],
};
