import { cookies } from "next/headers";
import { API_URL } from "@/lib/cases/api";
import { VOTER_COOKIE } from "@/lib/cases/voter-proxy";
import type { WeeklyResponse } from "@/lib/weekly/types";
import { WeeklyCaseFileCard } from "./WeeklyCaseFileCard";

/**
 * 홈 최상단 "이번 주의 사건 파일". 사건 202건에 흩어진 참여를 한 주에 한 사건으로 모음.
 * 내가 이미 골랐는지는 투표자 쿠키로 서버에서 알아내 첫 화면부터 결과를 보여 줌.
 * 이번 주 사건을 정하지 않았거나 API가 꺼져 있으면 아무것도 그리지 않음 (홈 나머지는 그대로)
 */
export async function WeeklyCaseFile() {
  const voterId = (await cookies()).get(VOTER_COOKIE)?.value;
  let data: WeeklyResponse | null = null;
  try {
    const res = await fetch(`${API_URL}/weekly/current`, {
      cache: "no-store",
      headers: voterId ? { "x-voter-id": voterId } : undefined,
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) data = (await res.json()) as WeeklyResponse;
  } catch {
    return null;
  }
  if (!data?.pick) return null;
  return <WeeklyCaseFileCard initial={data.pick} />;
}

