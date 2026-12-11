import type { Metadata } from "next";
import Link from "@/i18n/Link";
import Image from "next/image";
import { FaInstagram, FaYoutube } from "react-icons/fa";
import { LuArrowRight, LuBookOpen, LuHeart, LuHeartHandshake, LuMail, LuShieldCheck } from "react-icons/lu";
import { PageShell } from "@/components/v2/PageShell";
import { INSTAGRAM_URL, SUPPORT_URL, SUPPORT_URL_KO, YOUTUBE_URL } from "@/lib/site";
import { MySettings } from "./MySettings";
import { connection } from "next/server";
import { Suspense } from "react";
import { fetchMe, fetchProviders } from "@/lib/account/session";
import { MyRecords } from "./MyRecords";
import { NicknameForm } from "./NicknameForm";
import { WithdrawButton } from "./WithdrawButton";
import type { Me } from "@/lib/account/types";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getT();
  return { title: locale === "en" ? "My page" : "마이페이지", robots: { index: false, follow: false } };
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
    <PageShell room="me">
      <div className="me">
        <Suspense fallback={<div className="me-card h-40 animate-pulse" aria-hidden />}>
          <MyPage searchParams={searchParams} en={en} />
        </Suspense>
      </div>
    </PageShell>
  );
}

/**
 * 마이페이지 (휴대폰 독의 MY). 로그인 안 해도 프로필 자리·로그인하면 좋은 점·설정·도움이 보이고,
 * 로그인하면 같은 자리에 내 기록과 계정 관리가 들어옴
 */
async function MyPage({ searchParams, en }: { searchParams: PageProps<"/[locale]/me">["searchParams"]; en: boolean }) {
  // 사람마다 다른 화면(쿠키) → 요청 시점에 그림
  await connection();
  const me = await fetchMe().catch(() => null);
  const sp = await searchParams;
  return (
    <>
      {me ? <Profile me={me} en={en} /> : <Guest en={en} />}
      {me && <LoggedIn me={me} sp={sp} en={en} />}
      <MySettings />
      <InfoLinks en={en} />
      {me && <Account en={en} />}
    </>
  );
}

function Avatar() {
  return (
    <span className="me-avatar">
      <Image src="/images/brand/baramong-detective.png" alt="" width={120} height={142} />
    </span>
  );
}

function Guest({ en }: { en: boolean }) {
  // 수사 노트·형량 의견·바람개비는 로그인 없이도 남길 수 있음 (브라우저 익명 ID). 로그인하면 그 기록이 계정으로 합쳐짐
  const perks = en
    ? [
        ["Keep your records safe", "Without signing in, what you leave lives only in this browser. Sign in and it's kept in your account."],
        ["Any device", "Pick up your notes and pinwheels on your phone or computer."],
        ["Everything in one place", "See your answers, questions, sentence views and pinwheels here."],
        ["Your own name", "Use a nickname of your own instead of a random wind name."],
      ]
    : [
        ["기록 지키기", "로그인 없이 남긴 기록은 이 브라우저에만 있어요. 로그인하면 계정에 안전하게 보관돼요."],
        ["어느 기기에서든", "휴대폰에서 남긴 수사 노트와 바람개비를 컴퓨터에서도 이어 봐요."],
        ["한곳에 모아 보기", "내가 남긴 답변·질문·형량 의견·바람개비를 여기서 모아 봐요."],
        ["내 닉네임", "무작위 바람 이름 대신 내가 정한 닉네임으로 남겨요."],
      ];
  return (
    <>
      <section className="me-card me-profile" aria-labelledby="me-title">
        <Avatar />
        <div className="min-w-0">
          <p className="hv2-eyebrow">My page</p>
          <h1 id="me-title" className="me-name">{en ? "Welcome, guest" : "반가워요, 손님"}</h1>
          <p className="me-sub">{en ? "Notes, sentence views and pinwheels work without signing in. Sign in to keep them." : "수사 노트·형량 의견·바람개비는 로그인 없이도 남길 수 있어요. 로그인하면 그 기록을 계속 간직해요."}</p>
        </div>
        <Link href={en ? "/login?next=/en/me" : "/login?next=/me"} className="hv2-cta me-profile__cta">
          {en ? "Sign in / Join" : "로그인 · 가입하기"} <LuArrowRight aria-hidden />
        </Link>
        <p className="me-note">{en ? "Naver · Google · Apple, in one tap. No separate password." : "네이버·구글·Apple로 한 번에. 따로 비밀번호를 만들지 않아요."}</p>
      </section>
      <section className="me-group" aria-labelledby="me-perks">
        <h2 id="me-perks" className="me-group__h">{en ? "Why sign in" : "로그인하면 좋은 점"}</h2>
        <ul className="me-perks">
          {perks.map(([t, d]) => (
            <li key={t}>
                            <b>{t}</b>
              <span>{d}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Profile({ me, en }: { me: Me; en: boolean }) {
  const P = en ? PROVIDER_EN : PROVIDER;
  return (
    <section className="me-card me-profile" aria-labelledby="me-title">
      <Avatar />
      <div className="min-w-0">
        <p className="hv2-eyebrow">My page</p>
        <h1 id="me-title" className="me-name">{en ? me.nickname : `${me.nickname}님`}</h1>
        <p className="me-sub">
          {en ? `${me.providers.map((p) => P[p]).join(" · ")} · since ${day(me.joinedAt, true)}` : `${me.providers.map((p) => P[p]).join("·")} 계정 · ${day(me.joinedAt)}부터`}
        </p>
      </div>
      <div className="me-profile__edit"><NicknameForm initial={me.nickname} /></div>
      <Counts counts={me.counts} en={en} />
    </section>
  );
}

function LoggedIn({ me, sp, en }: { me: Me; sp: Awaited<PageProps<"/[locale]/me">["searchParams"]>; en: boolean }) {
  return (
    <>
      {sp.error === "withdraw" && (
        <p className="mt-4 rounded-lg bg-clay-wash px-4 py-3 text-sm text-clay-ink-deep">{en ? "Couldn't delete your account. Please try again shortly." : "탈퇴하지 못했습니다. 잠시 후 다시 시도해 주세요."}</p>
      )}
      <section className="me-group" aria-labelledby="me-records">
        <h2 id="me-records" className="me-group__h">{en ? "My records" : "내 기록"}</h2>
        <MyRecords
          initial={{ answers: me.answers, questions: me.questions, votes: me.votes, clouds: me.clouds, inquiries: me.inquiries }}
          counts={me.counts}
        />
      </section>
      <Suspense fallback={null}><Providers me={me} link={typeof sp.link === "string" ? sp.link : undefined} en={en} /></Suspense>
    </>
  );
}

async function Providers({ me, link, en }: { me: Me; link?: string; en: boolean }) {
  const P = en ? PROVIDER_EN : PROVIDER;
  const providers = await fetchProviders();
  return (
    <section className="me-group" aria-labelledby="linked-logins">
      <h2 id="linked-logins" className="me-group__h">{en ? "Connected sign-in methods" : "로그인 수단 연결"}</h2>
      <div className="me-list p-4">
        <p className="text-sm leading-6 text-muted">{en ? "Connect another sign-in method to see the same records with it." : "다른 로그인 수단도 연결하면 같은 기록을 볼 수 있어요. 이미 다른 계정에 연결된 수단은 연결할 수 없어요."}</p>
        {link && <p role="status" className="mt-3 text-sm text-brand-fg">{LINK_MSG[link]?.[en ? 1 : 0] ?? ""}</p>}
        <ul className="mt-3 flex flex-wrap gap-2">
          {([["NAVER", "naver"], ["GOOGLE", "google"], ["APPLE", "apple"]] as const).filter(([provider, key]) => providers[key] || me.providers.includes(provider)).map(([provider, key]) => (
            <li key={key}>{me.providers.includes(provider) ? <span className="inline-flex rounded-full border border-line px-4 py-2 text-sm text-muted">{en ? `${P[provider]} connected` : `${P[provider]} 연결됨`}</span> : <a href={`/api/auth/${key}?link=1`} className="inline-flex rounded-full border border-line px-4 py-2 text-sm">{en ? `Connect ${P[provider]}` : `${P[provider]} 연결하기`}</a>}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function InfoLinks({ en }: { en: boolean }) {
  const support = en ? SUPPORT_URL : SUPPORT_URL_KO;
  const items: { href: string; label: string; icon: React.ReactNode; external?: boolean }[] = [
    { href: "/help", label: en ? "When you need help" : "도움이 필요할 때", icon: <LuHeartHandshake /> },
    { href: "/principles", label: en ? "Why we keep records" : "우리가 기록하는 이유", icon: <LuBookOpen /> },
    { href: "/contact", label: en ? "Contact us" : "문의하기", icon: <LuMail /> },
    ...(support ? [{ href: support, label: en ? "Support Wishwind" : "위시윈드 응원하기", icon: <LuHeart />, external: true }] : []),
    { href: INSTAGRAM_URL, label: "Instagram @wishwind.log", icon: <FaInstagram />, external: true },
    { href: YOUTUBE_URL, label: "YouTube @wishwindlog", icon: <FaYoutube />, external: true },
    { href: "/privacy", label: en ? "Privacy policy" : "개인정보처리방침", icon: <LuShieldCheck /> },
  ];
  return (
    <section className="me-group" aria-labelledby="me-info">
      <h2 id="me-info" className="me-group__h">{en ? "Help & info" : "도움 · 정보"}</h2>
      <ul className="me-list">
        {items.map((it) => (
          <li key={it.href}>
            {it.external ? (
              <a href={it.href} target="_blank" rel="noreferrer noopener" className="me-link"><span aria-hidden className="me-link__i">{it.icon}</span>{it.label}<LuArrowRight aria-hidden className="me-link__go" /></a>
            ) : (
              <Link href={it.href} className="me-link"><span aria-hidden className="me-link__i">{it.icon}</span>{it.label}<LuArrowRight aria-hidden className="me-link__go" /></Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Account({ en }: { en: boolean }) {
  return (
    <section className="me-group" aria-labelledby="me-account">
      <h2 id="me-account" className="me-group__h">{en ? "Account" : "계정"}</h2>
      <div className="me-list p-4">
        <div className="flex flex-wrap items-center gap-3">
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="hv2-cta hv2-cta--ghost">{en ? "Sign out" : "로그아웃"}</button>
          </form>
          <WithdrawButton />
        </div>
        <p className="mt-3 text-xs leading-5 text-subtle">
          {en ? "Deleting your account removes only the sign-in link; what you wrote stays as anonymous posts. To delete posts, " : "탈퇴하면 계정 연결 정보만 지워지고, 남긴 글은 익명 글로 남습니다. 글을 지우고 싶다면 "}
          <Link href="/contact" className="font-semibold text-jade-ink">{en ? "contact us" : "문의하기"}</Link>
          {en ? "." : "로 알려 주세요."}
        </p>
      </div>
    </section>
  );
}

function Counts({ counts, en }: { counts: Me["counts"]; en: boolean }) {
  const items = [
    [en ? "Answers" : "답변", counts.answers],
    [en ? "Questions" : "질문", counts.questions],
    [en ? "Me too" : "나도 궁금", counts.curious],
    [en ? "Sentences" : "형량 의견", counts.votes],
    [en ? "Pinwheels" : "바람개비", counts.clouds],
  ] as const;
  return (
    <dl className="me-counts">
      {items.map(([label, n]) => (
        <div key={label}>
          <dd>{n}</dd>
          <dt>{label}</dt>
        </div>
      ))}
    </dl>
  );
}
