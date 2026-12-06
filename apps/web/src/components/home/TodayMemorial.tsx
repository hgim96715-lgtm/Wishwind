import Link from "next/link";
import { connection } from "next/server";
import { LuCalendarHeart } from "react-icons/lu";
import { API_URL, localeQuery } from "@/lib/cases/api";
import type { CaseChangeWithCase } from "@/lib/cases/types";
import { getLocale } from "@/i18n/server";
import { localizePath } from "@/i18n/config";

/** 받침이 있으면 "이에요", 없으면 "예요" */
function copula(word: string) {
  const code = word.trim().charCodeAt(word.trim().length - 1);
  const hasFinal = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
  return hasFinal ? "이에요" : "예요";
}

/**
 * 오늘(한국 시간)이 기념일인 날에만 홈에 걸리는 한 줄 안내. 기념일이 아닌 날, 또는 API가 꺼져 있으면 아무것도 그리지 않음.
 * 이름 끝의 영어 괄호 표기는 한국어 문구에서는 떼고, 영어 페이지에서는 그 영어 표기를 씀
 */
export async function TodayMemorial() {
  await connection();
  const locale = await getLocale();
  let items: CaseChangeWithCase[] = [];
  try {
    const res = await fetch(`${API_URL}/cases/changes${localeQuery(locale)}`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    items = ((await res.json()) as { items: CaseChangeWithCase[] }).items;
  } catch {
    return null;
  }
  // eslint-disable-next-line react-hooks/purity
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const mmdd = kst.toISOString().slice(5, 10);
  const today = items.find((c) => c.kind === "DAY" && c.observedOn === mmdd);
  if (!today) return null;

  const en = locale === "en";
  const month = Number(mmdd.slice(0, 2));
  const day = Number(mmdd.slice(3, 5));
  const match = today.name.match(/^(.*?)\s*\((.+)\)\s*$/);
  const korean = (match ? match[1] : today.name).trim();
  // API가 영어 번역을 덧씌웠으면(한글 없음) 그 이름, 아니면 괄호 안 영어 표기
  const english = !/[가-힣]/.test(today.name) ? today.name.trim() : match ? match[2].trim() : today.name;
  const date = en ? new Date(Date.UTC(2000, month - 1, day)).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" }) : `${month}월 ${day}일`;

  return (
    // 늦게 도착해도 아래 내용이 툭 밀리지 않고 부드럽게 열리도록 높이를 0에서 펼침
    <div className="memorial-reveal">
      <div className="min-h-0 overflow-hidden px-0.5 pt-3">
    <Link
      href={localizePath("/changes", locale)}
      className="group relative mx-auto mb-5 flex w-full max-w-xl items-center gap-3 rounded-md border border-dashed border-ink-faint/70 bg-paper px-4 py-3 text-sm shadow-[0_8px_20px_-16px_rgb(0_0_0/0.5)] outline-none transition-colors hover:border-brand-fg focus-visible:ring-2 focus-visible:ring-foreground md:mb-7"
    >
      <span aria-hidden className="absolute -top-2 left-6 h-3.5 w-12 rotate-[-3deg] bg-[#e3cf8f]/80" />
      <LuCalendarHeart aria-hidden className="size-5 shrink-0 text-brand-fg" />
      <span className="min-w-0 break-keep">
        {/* 날짜 줄과 이름 줄을 나눠서, 좁은 화면에서도 이름이 어중간하게 끊기지 않게 함 */}
        <span className="block text-xs font-semibold text-muted">{en ? `Today · ${date}` : `오늘은 ${date}`}</span>
        <strong className="mt-0.5 block font-display text-[17px] font-extrabold leading-snug text-foreground">
          {en ? english : <>{korean}{copula(korean)}</>}
        </strong>
      </span>
      <span aria-hidden className="ml-auto shrink-0 text-muted transition-transform group-hover:translate-x-0.5">→</span>
    </Link>
      </div>
    </div>
  );
}
