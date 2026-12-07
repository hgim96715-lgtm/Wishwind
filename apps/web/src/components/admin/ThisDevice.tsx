import { cookies } from "next/headers";
import { setDeviceExcluded } from "@/app/admin/actions";
import { NO_ANALYTICS_COOKIE } from "@/lib/admin/session";

/** 관리자 본인 기기: 이 기기에서 둘러본 것은 세지 않음 (관리실에 로그인하면 자동으로 켜짐) */
export async function ThisDevice() {
  const excluded = (await cookies()).get(NO_ANALYTICS_COOKIE)?.value === "1";
  return (
    <form
      action={setDeviceExcluded.bind(null, !excluded)}
      className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
    >
      <span className="ad-lamp" data-off={excluded ? undefined : ""} aria-hidden />
      <p className={excluded ? "text-foreground" : "text-muted"}>
        {excluded ? "이 기기는 방문 집계에서 빠져 있어요" : "이 기기의 방문도 집계돼요"}
      </p>
      <details className="text-muted">
        <summary className="cursor-pointer underline-offset-2 hover:underline">자세히</summary>
        <p className="mt-1 max-w-xl leading-5">휴대폰과 태블릿도 각각 같은 브라우저에서 관리실에 로그인하면 제외됩니다. 인스타그램·유튜브 앱 안에서 연 브라우저와 사파리·크롬은 서로 별개이므로 각각 설정해야 합니다. 시크릿 모드나 브라우저 데이터 삭제 후에는 다시 설정해야 합니다.</p>
      </details>
      <button type="submit" className="ml-auto shrink-0 rounded-full border border-line px-3 py-1 hover:border-foreground/40">
        {excluded ? "이 기기도 세기" : "이 기기 빼기"}
      </button>
    </form>
  );
}

