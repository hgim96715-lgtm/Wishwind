import Link from "@/i18n/Link";
import { cookies } from "next/headers";
import { ADMIN_HINT_COOKIE } from "@/lib/admin/session";
import { fetchNickname, isLoggedIn } from "@/lib/account/session";

/** 홈 오른쪽 위 작은 링크. 관리실에서 둘러보는 중이면 로그인 대신 복귀 링크를 보여 줌 */
export async function AccountLink() {
  const adminViewing = (await cookies()).get(ADMIN_HINT_COOKIE)?.value === "1";
  const loggedIn = await isLoggedIn();
  const nickname = loggedIn ? await fetchNickname() : null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* 관리실은 다른 뿌리 레이아웃이라 화면 전환 대신 새로 불러옴 (중간에 메뉴가 멈춘 채 보이던 문제) */}
      {adminViewing ? (
        <a href="/admin" className="inline-flex items-center rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-muted transition-colors hover:text-foreground">관리실로 돌아가기</a>
      ) : (
        <Link href={loggedIn ? "/me" : "/login"} className="inline-flex items-center rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-muted transition-colors hover:text-foreground">
          {loggedIn ? (nickname ? `${nickname}님의 기록` : "내 기록") : "로그인"}
        </Link>
      )}
      {loggedIn && <form action="/api/auth/logout" method="post"><button type="submit" className="inline-flex items-center rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-muted transition-colors hover:text-foreground">로그아웃</button></form>}
    </div>
  );
}
