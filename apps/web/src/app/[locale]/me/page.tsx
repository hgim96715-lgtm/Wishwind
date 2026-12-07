import type { Metadata } from "next";
import Link from "@/i18n/Link";
import { HomeLogo } from "@/components/common/HomeLogo";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { fetchMe, fetchProviders } from "@/lib/account/session";
import { MyRecords } from "./MyRecords";
import { NicknameForm } from "./NicknameForm";
import { WithdrawButton } from "./WithdrawButton";
import type { Me } from "@/lib/account/types";
import { getT } from "@/i18n/server";
import { localizePath } from "@/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getT();
  return { title: locale === "en" ? "My records" : "나의 기록", robots: { index: false, follow: false } };
}

const PROVIDER = { NAVER: "네이버", GOOGLE: "구글", APPLE: "Apple" } as const;
const PROVIDER_EN = { NAVER: "Naver", GOOGLE: "Google", APPLE: "Apple" } as const;

const day = (iso: string, en = false) =>
  new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" }).format(new Date(iso));

const LINK_MSG: Record<string, [string, string]> = {
  success: ["로그인 수단을 연결했습니다.", "Sign-in method connected."],
  conflict: ["이미 다른 위시윈드 계정에 연결된 로그인 수단입니다.", "That sign-in method is already connected to another Wishwind account."],
  failed: ["연결하지 못했습니다. 잠시 후 다시 시도해 주세요.", "Couldn't connect. Please try again shortly."],
  expired: ["로그인 상태가 바뀌어 연결을 취소했습니다.", "Your sign-in changed, so the connection was cancelled."],
  cancelled: ["연결을 취소했습니다.", "Connection cancelled."],
  apple_https: ["Apple 로그인 연결은 HTTPS 사이트에서 이용할 수 있습니다.", "Connecting Apple sign-in only works on an HTTPS site."],
};

export default async function MePage({ searchParams }: PageProps<"/[locale]/me">) {
  const { locale } = await getT();
  const en = locale === "en";
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-6 md:py-16">
      <MobileSiteHeader />
      <div className="hidden md:block"><HomeLogo /></div>
      <p className="mt-10 font-mono text-[0.6875rem] uppercase tracking-[0.2em] text-subtle">Case Log</p>
      {/* 세션 쿠키로 요청마다 불러오는 부분 (제목의 닉네임 포함) */}
      <Suspense
        fallback={
          <>
            <h1 className="text-3xl font-semibold tracking-tight">{en ? "Records" : "기록"}</h1>
            <div className="mt-8 h-64 animate-pulse rounded-xl bg-line/50" />
          </>
        }
      >
        <MyLog searchParams={searchParams} en={en} />
      </Suspense>
    </main>
  );
}

async function MyLog({ searchParams, en }: { searchParams: PageProps<"/[locale]/me">["searchParams"]; en: boolean }) {
  const P = en ? PROVIDER_EN : PROVIDER;
  // 사람마다 다른 화면(쿠키) → 요청 시점에 그린다고 먼저 알림. 이후의 API 호출·시각 계산이 미리 그리기(prerender)에 섞이지 않음
  await connection();
  const me = await fetchMe();
  if (!me) redirect(en ? `${localizePath("/login", "en")}?next=/en/me` : "/login?next=/me");
  const sp = await searchParams;
  const providers = await fetchProviders();

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{en ? `${me.nickname}'s records` : `${me.nickname}님의 기록`}</h1>
      <NicknameForm initial={me.nickname} />
      <p className="mt-3 text-sm text-muted">
        {en ? `${me.providers.map((p) => P[p]).join(" · ")} account · with us since ${day(me.joinedAt, true)}` : `${me.providers.map((p) => P[p]).join("·")} 계정 · ${day(me.joinedAt)}부터 함께하고 있습니다`}
      </p>
      {sp.error === "withdraw" && (
        <p className="mt-4 rounded-lg bg-clay-wash px-4 py-3 text-sm text-clay-ink-deep">{en ? "Couldn't delete your account. Please try again shortly." : "탈퇴하지 못했습니다. 잠시 후 다시 시도해 주세요."}</p>
      )}

      <section className="mt-8 rounded-xl border border-line bg-surface p-5" aria-labelledby="linked-logins">
        <h2 id="linked-logins" className="font-semibold">{en ? "Connected sign-in methods" : "로그인 수단 연결"}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{en ? "Connect another sign-in method to see the same records with it. A method already connected to another account can't be added." : "다른 로그인 수단도 본인 인증 후 연결하면 같은 기록을 볼 수 있습니다. 이미 다른 계정에 연결된 수단은 연결할 수 없습니다."}</p>
        {typeof sp.link === "string" && <p role="status" className="mt-3 text-sm text-brand-fg">{LINK_MSG[sp.link]?.[en ? 1 : 0] ?? ""}</p>}
        <ul className="mt-4 flex flex-wrap gap-2">
          {([['NAVER', 'naver'], ['GOOGLE', 'google'], ['APPLE', 'apple']] as const).filter(([provider, key]) => providers[key] || me.providers.includes(provider)).map(([provider, key]) => (
            <li key={key}>{me.providers.includes(provider) ? <span className="inline-flex rounded-full border border-line px-4 py-2 text-sm text-muted">{en ? `${P[provider]} connected` : `${P[provider]} 연결됨`}</span> : <a href={`/api/auth/${key}?link=1`} className="inline-flex rounded-full border border-line px-4 py-2 text-sm hover:bg-background">{en ? `Connect ${P[provider]}` : `${P[provider]} 연결하기`}</a>}</li>
          ))}
        </ul>
      </section>
      <Counts counts={me.counts} en={en} />

      <MyRecords
        initial={{ answers: me.answers, questions: me.questions, votes: me.votes, clouds: me.clouds, inquiries: me.inquiries }}
        counts={me.counts}
      />

      <div className="mt-16 flex flex-wrap items-center gap-3 border-t border-line pt-6">
        <form action="/api/auth/logout" method="post">
          <button type="submit" className="rounded-full border border-line bg-surface px-4 py-2 text-sm hover:bg-white">
            {en ? "Sign out" : "로그아웃"}
          </button>
        </form>
        <WithdrawButton />
        <p className="w-full text-xs leading-5 text-subtle">
          {en ? "Deleting your account removes only the sign-in link; what you wrote stays as anonymous posts. To delete posts, " : "탈퇴하면 계정 연결 정보만 지워지고, 남긴 글은 익명 글로 남습니다. 글을 지우고 싶다면 "}
          <Link href="/contact" className="font-semibold text-jade-ink hover:text-foreground">
            {en ? "contact us" : "문의하기"}
          </Link>
          {en ? "." : "로 알려 주세요."}
        </p>
      </div>
    </>
  );
}

function Counts({ counts, en }: { counts: Me["counts"]; en: boolean }) {
  const items = [
    [en ? "Answers" : "답변", counts.answers],
    [en ? "Questions" : "질문", counts.questions],
    [en ? "Me too" : "나도 궁금", counts.curious],
    [en ? "Sentence views" : "형량 의견", counts.votes],
    [en ? "Pinwheels" : "바람개비", counts.clouds],
  ] as const;
  return (
    <dl className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-5">
      {items.map(([label, n]) => (
        <div key={label} className="rounded-xl border border-line bg-surface px-3 py-3 text-center">
          <dt className="text-xs text-subtle">{label}</dt>
          <dd className="mt-1 font-mono text-xl font-semibold">{n}</dd>
        </div>
      ))}
    </dl>
  );
}
