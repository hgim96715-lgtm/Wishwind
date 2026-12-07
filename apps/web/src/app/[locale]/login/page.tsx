import { cookies } from "next/headers";
import { FaApple } from "react-icons/fa";
import type { Metadata } from "next";
import Link from "@/i18n/Link";
import Image from "next/image";
import { HomeLogo } from "@/components/common/HomeLogo";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { fetchProviders, isLoggedIn, LAST_PROVIDER_COOKIE } from "@/lib/account/session";
import { getT } from "@/i18n/server";
import { localizePath } from "@/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getT();
  const en = locale === "en";
  return {
    robots: { index: false, follow: false },
    title: en ? "Sign in" : "로그인",
    description: en ? "Sign in to see your case notes and pinwheels on any device." : "로그인하면 남긴 수사 노트와 바람개비를 어느 기기에서든 모아 볼 수 있습니다.",
  };
}

const ERRORS: Record<string, string> = {
  cancelled: "로그인을 취소했습니다.",
  state: "로그인 요청이 만료됐습니다. 다시 시도해 주세요.",
  login: "로그인하지 못했습니다. 다시 시도해 주세요.",
  unavailable: "지금은 로그인할 수 없습니다. 잠시 후 다시 시도해 주세요.",
  provider: "지원하지 않는 로그인 방법입니다.",
  apple_https: "Apple 로그인은 HTTPS 주소에서만 이용할 수 있습니다. 로컬 화면에서는 로그인할 수 없습니다.",
};
const ERRORS_EN: Record<string, string> = {
  cancelled: "Sign-in was cancelled.",
  state: "The sign-in request expired. Please try again.",
  login: "Couldn't sign you in. Please try again.",
  unavailable: "Sign-in isn't available right now. Please try again shortly.",
  provider: "That sign-in method isn't supported.",
  apple_https: "Sign in with Apple only works on an HTTPS address, not on a local preview.",
};

// 쿠키·검색어·API를 읽는 부분만 Suspense 안에서 요청마다 그림 (cacheComponents: 바깥은 정적 셸)
export default async function LoginPage({ searchParams }: PageProps<"/[locale]/login">) {
  const { locale } = await getT();
  const en = locale === "en";
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-6 md:py-16">
      <MobileSiteHeader />
      <div className="hidden md:block"><HomeLogo /></div>
      <div className="mx-auto max-w-md">
        {/* 수사 노트를 맡기는 신분증 카드: 마스킹 테이프로 붙인 종이 */}
        <section className="relative mt-9 rotate-[-0.5deg] rounded-md border border-line bg-surface px-6 pb-7 pt-9 shadow-[0_12px_26px_-16px_rgb(0_0_0/0.5)] md:mt-12">
          <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-[-3deg] bg-[#e3cf8f]/80 shadow-sm" />
          <div className="flex items-center gap-4">
            <Image src="/images/rooms/login-character.webp" alt="" width={256} height={256} priority unoptimized className="size-20 shrink-0 rotate-[-4deg] object-contain drop-shadow-[0_6px_8px_rgb(0_0_0/0.25)]" />
            <div className="min-w-0">
              <h1 className="font-display text-3xl font-extrabold tracking-tight">{en ? "Sign in" : "로그인"}</h1>
              <p className="mt-1 text-sm text-muted">{en ? "Keep your case notes together" : "수사 노트를 모아 두는 곳"}</p>
            </div>
          </div>
          <p className="mt-5 border-t border-dashed border-ink-faint/70 pt-5 text-[0.9375rem] leading-7 text-muted">
            {en
              ? "You can browse every case and leave case notes without signing in. When you sign in, what you've left on this device moves to your account, and you can see it on any device."
              : "로그인하지 않아도 모든 사건을 둘러보고 수사 노트를 남길 수 있습니다. 로그인하면 지금까지 이 기기에서 남긴 기록이 계정으로 옮겨지고, 다른 기기에서도 내 기록을 모아 볼 수 있습니다."}
          </p>

          <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-md bg-line/50" />}>
            <LoginOptions searchParams={searchParams} locale={locale} />
          </Suspense>
        </section>

        <p className="mt-7 px-1 text-xs leading-6 text-subtle">
          {en ? "We don't collect your email, name or photo — only an account number and the nickname you choose. See our " : "이메일·이름·사진은 받지 않고, 계정을 구분하는 번호와 직접 정한 닉네임만 저장합니다. 자세한 내용은 "}
          <Link href="/privacy" className="font-semibold text-jade-ink hover:text-foreground">
            {en ? "privacy policy" : "개인정보 처리방침"}
          </Link>
          {en ? " for details." : "에서 볼 수 있습니다."}
        </p>
      </div>
    </main>
  );
}

async function LoginOptions({ searchParams, locale }: { searchParams: PageProps<"/[locale]/login">["searchParams"]; locale: "ko" | "en" }) {
  const en = locale === "en";
  // 사람마다 다른 화면(쿠키) → 요청 시점에 그린다고 먼저 알림. 이후의 API 호출·시각 계산이 미리 그리기(prerender)에 섞이지 않음
  await connection();
  if (await isLoggedIn()) redirect(localizePath("/me", locale));
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? (en ? ERRORS_EN : ERRORS)[sp.error] : undefined;
  const next = typeof sp.next === "string" ? `?next=${encodeURIComponent(sp.next)}` : "";
  const providers = await fetchProviders();
  const lastProvider = (await cookies()).get(LAST_PROVIDER_COOKIE)?.value;
  const none = !providers.naver && !providers.google && !providers.apple;

  return (
    <>
      {error && <p className="mt-5 rounded-md border border-clay-ink/30 bg-clay-wash px-4 py-3 text-sm text-clay-ink-deep">{error}</p>}

      <div className="mt-6 flex flex-col gap-3">
        {providers.naver && (
          <a
            href={`/api/auth/naver${next}`}
            className="relative flex h-12 items-center justify-center rounded-md bg-[#03c75a] shadow-[0_2px_0_rgb(0_0_0/0.18)] text-[0.9375rem] font-semibold text-white transition-colors hover:bg-[#02b350]"
          >
            <NaverLogo />
            {en ? "Continue with Naver" : "네이버로 계속하기"}
            {lastProvider === "naver" && <span className="absolute right-3 rounded-full bg-black/15 px-2 py-0.5 text-[0.6875rem]">{en ? "Last used" : "최근 로그인"}</span>}
          </a>
        )}
        {providers.google && (
          <a
            href={`/api/auth/google${next}`}
            className="relative flex h-12 items-center justify-center rounded-md border border-[#dadce0] bg-white shadow-[0_2px_0_rgb(0_0_0/0.1)] text-[0.9375rem] font-semibold text-[#1f1f1f] transition-colors hover:bg-[#f8f9fa]"
          >
            <GoogleLogo />
            {en ? "Continue with Google" : "Google로 계속하기"}
            {lastProvider === "google" && <span className="absolute right-3 rounded-full bg-neutral-100 px-2 py-0.5 text-[0.6875rem]">{en ? "Last used" : "최근 로그인"}</span>}
          </a>
        )}
        {providers.apple && (
          <a href={`/api/auth/apple${next}`} className="relative flex h-12 items-center justify-center rounded-md bg-black shadow-[0_2px_0_rgb(0_0_0/0.3)] text-[0.9375rem] font-semibold text-white transition-colors hover:bg-neutral-800">
            <FaApple aria-hidden className={LOGO_SLOT} />{en ? "Continue with Apple" : "Apple로 계속하기"}
            {lastProvider === "apple" && <span className="absolute right-3 rounded-full bg-white/20 px-2 py-0.5 text-[0.6875rem]">{en ? "Last used" : "최근 로그인"}</span>}
          </a>
        )}
        {none && (
          <p className="rounded-md border border-dashed border-ink-faint/70 px-4 py-3 text-sm text-muted">{en ? "Sign-in is coming soon." : "로그인은 준비 중입니다. 조금만 기다려 주세요."}</p>
        )}
      </div>
    </>
  );
}

/** 버튼 왼쪽에 고정되는 로고 자리. 글자는 버튼 가운데 그대로 둠 */
const LOGO_SLOT = "absolute left-4 top-1/2 size-5 -translate-y-1/2";

/** 네이버 로그인 버튼 가이드의 흰색 N 로고 */
function NaverLogo() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className={LOGO_SLOT}>
      <path fill="#fff" d="M13.56 10.7 6.17 0H0v20h6.44V9.3L13.83 20H20V0h-6.44z" transform="translate(2.5 2.5) scale(0.75)" />
    </svg>
  );
}

/** Google 로그인 버튼 가이드의 네 가지 색 G 로고 */
function GoogleLogo() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={LOGO_SLOT}>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
