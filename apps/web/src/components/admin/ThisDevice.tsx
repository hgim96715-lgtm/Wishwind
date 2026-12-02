import { cookies } from "next/headers";
import { setDeviceExcluded } from "@/app/admin/actions";
import { NO_ANALYTICS_COOKIE } from "@/lib/admin/session";

/** 관리자 본인 기기: 이 기기에서 둘러본 것은 세지 않음 (관리실에 로그인하면 자동으로 켜짐) */
export async function ThisDevice() {
  const excluded = (await cookies()).get(NO_ANALYTICS_COOKIE)?.value === "1";
  return (
    <form
      action={setDeviceExcluded.bind(null, !excluded)}
      className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-sm"
    >
      <p className={excluded ? "text-jade-ink" : "text-muted"}>
        {excluded
          ? "이 기기에서 둘러본 것은 방문자 분석에 넣지 않습니다. 폰 등 다른 기기는 그 기기에서 관리실에 한 번 로그인하면 똑같이 빠집니다."
          : "이 기기에서 둘러본 것도 지금은 방문자로 셉니다."}
      </p>
      <button type="submit" className="shrink-0 rounded-full border border-line px-3 py-1 text-xs hover:bg-black/5">
        {excluded ? "이 기기도 세기" : "이 기기 빼기"}
      </button>
    </form>
  );
}

