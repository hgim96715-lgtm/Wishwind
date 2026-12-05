import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/i18n/Link";
import type { IconType } from "react-icons";
import {
  LuArrowRight,
  LuEyeOff,
  LuFileCheck2,
  LuHandHeart,
  LuMessageSquareWarning,
  LuScale,
  LuSearchCheck,
  LuShieldCheck,
} from "react-icons/lu";
import { HomeLogo } from "@/components/common/HomeLogo";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getT();
  return locale === "en"
    ? pageMeta(locale, "/principles", { title: "Our principles", description: "How Wishwind records cases and missing-person information, and how we handle corrections and removal requests." })
    : pageMeta(locale, "/principles", { title: "운영 원칙", description: "Wishwind가 사건과 실종 정보를 어떤 기준으로 기록하고, 정정·삭제 요청을 어떻게 처리하는지 안내합니다." });
}

/** 화면에 적힌 기준은 실제 동작(출처 검토, AI 검사·신고 숨김, 신상공개 결정 확인, 실종자 목록 동기화)과 같아야 함 */
const PRINCIPLES: { icon: IconType; title: string; body: string }[] = [
  {
    icon: LuFileCheck2,
    title: "확인된 사실만 기록합니다",
    body: "사건 기록은 판결문, 정부·수사기관 발표, 언론 보도를 바탕으로 하며 출처를 함께 표시합니다. 공개하기 전에 출처가 2곳 이상인지, 내용이 서로 어긋나지 않는지 사람이 직접 검토합니다.",
  },
  {
    icon: LuHandHeart,
    title: "피해자와 가족이 먼저입니다",
    body: "잔혹한 장면을 자세히 묘사하거나 자극적인 제목을 쓰지 않습니다. 피해자의 실명·사진은 이미 공개적으로 알려진 범위 안에서만 쓰고, 가족이 원하지 않으면 내립니다.",
  },
  {
    icon: LuScale,
    title: "가해자 정보는 법이 공개한 만큼만 다룹니다",
    body: "가해자의 이름·사진은 법에 따라 신상공개가 결정된 경우에만 보여 주고, 결정한 기관과 날짜를 함께 적습니다.",
  },
  {
    icon: LuMessageSquareWarning,
    title: "누군가를 범인으로 단정하지 않습니다",
    body: "수사 노트에서 특정인을 범인으로 단정하거나 피해자를 깎아내리는 글은 AI 검사로 먼저 거르고, 신고가 3건 쌓이면 자동으로 숨긴 뒤 관리자가 확인합니다.",
  },
  {
    icon: LuSearchCheck,
    title: "실종자 정보는 공식 자료만 씁니다",
    body: "경찰청 안전Dream과 미국 FBI가 공개한 자료만 보여 주고, 제보는 언제나 공식 창구(182·112, FBI)로 안내합니다. 기관 목록에서 빠진 분은 사이트에서도 더 이상 보여 드리지 않습니다.",
  },
  {
    icon: LuShieldCheck,
    title: "틀린 것은 바로 고칩니다",
    body: "잘못된 내용을 알려 주시면 출처를 다시 확인해 고치고 답변을 남깁니다. 고친 내용은 사건 기록에 반영합니다.",
  },
];

const PRINCIPLES_EN: { title: string; body: string }[] = [
  { title: "We record only verified facts", body: "Case files are based on court rulings, government and police announcements, and news reports, with sources shown. Before publishing, a person checks that there are at least two sources and that they agree." },
  { title: "Victims and families come first", body: "We don't describe brutal scenes in detail or use sensational headlines. Victims' names and photos are used only as far as they're already public, and we take them down if the family asks." },
  { title: "Offender details only as far as the law allows", body: "An offender's name and photo appear only when their identity has been officially disclosed under the law, with the deciding agency and date." },
  { title: "We don't name anyone as the culprit", body: "Case notes that name a specific person as the culprit or demean a victim are screened by AI first, and are hidden automatically after three reports until we review them." },
  { title: "Missing-person information comes only from official sources", body: "We show only records published by the Korean National Police (Safe Dream) and the US FBI, and always point tips to official channels (182 or 112 in Korea, the FBI). People removed from those lists are removed here too." },
  { title: "We fix mistakes quickly", body: "Tell us about an error and we'll recheck the sources, correct it and reply. Corrections are reflected in the case file." },
];

const STEPS_EN = [
  { title: "Send a request", body: "On the contact page, choose “Removal request” and tell us which case (or person) and which part. We don't ask for proof of identity." },
  { title: "We hide it first", body: "Requests from victims, families and people involved are reviewed before anything else, and as a rule the content is hidden until the review is done." },
  { title: "We review and reply", body: "We'll reply on the same page (or by email) within 7 days. If there's a reason the record needs to stay, we'll explain it." },
];

const STEPS = [
  { title: "요청 보내기", body: "문의하기에서 ‘삭제·비공개 요청’을 고르고, 어느 사건(또는 어느 분)의 어떤 부분인지 적어 주세요. 신분 증명 서류는 받지 않습니다." },
  { title: "먼저 가립니다", body: "피해자·가족·당사자의 요청은 다른 문의보다 먼저 확인하고, 검토가 끝날 때까지 해당 내용을 비공개로 돌리는 것을 원칙으로 합니다." },
  { title: "검토 후 알려 드립니다", body: "접수 후 7일 안에 처리 결과를 같은 페이지(또는 메일)로 알려 드립니다. 기록을 남겨야 하는 이유가 있다면 그 이유도 함께 설명합니다." },
];

export default async function PrinciplesPage() {
  const { locale } = await getT();
  const en = locale === "en";
  const principles = PRINCIPLES.map((p, i) => (en ? { ...p, ...PRINCIPLES_EN[i] } : p));
  const steps = en ? STEPS_EN : STEPS;
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-20 pt-6 md:py-16">
      <MobileSiteHeader />
      <div className="hidden md:block">
        <HomeLogo />
      </div>

      {/* 첫 화면: 한 문장 원칙 */}
      <header className="relative mt-4 overflow-hidden rounded-3xl border border-line bg-surface px-6 py-10 sm:px-10 md:mt-10 md:py-14">
        <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-jade/10 blur-2xl" />
        <span aria-hidden className="pointer-events-none absolute -bottom-20 left-10 size-56 rounded-full bg-brand/10 blur-2xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <Image src="/images/rooms/principles-character.webp" alt="" width={408} height={512} priority unoptimized className="h-24 w-auto shrink-0 object-contain sm:h-32" />
          <div>
            <p className="text-sm font-semibold text-jade-ink">{en ? "Our principles" : "운영 원칙"}</p>
            <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight md:text-4xl">
              {en ? "Remember without causing harm" : "기억하되, 상처 주지 않기"}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-muted md:text-base md:leading-8">
              {en
                ? "Wishwind isn't a place to consume crime stories. It's a place to remember victims, missing people and those who wait for them. So we decided up front what we record, what we don't, and what we do when someone asks."
                : "Wishwind는 사건을 소비하는 곳이 아니라, 피해자와 실종자 그리고 그들을 기다리는 사람들을 기억하는 곳입니다. 그래서 무엇을 기록하고 무엇을 기록하지 않을지, 요청이 오면 어떻게 할지를 먼저 정해 두었습니다."}
            </p>
          </div>
        </div>
      </header>

      {/* 여섯 가지 기준 */}
      <section aria-labelledby="principles-title" className="mt-14">
        <h2 id="principles-title" className="text-xl font-semibold tracking-tight md:text-2xl">{en ? "How we record" : "기록하는 기준"}</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {principles.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="group relative flex flex-col rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-jade/50">
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-xl bg-jade-wash text-jade-ink">
                  <Icon aria-hidden className="size-5" />
                </span>
                <span aria-hidden className="font-mono text-xs text-subtle">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-4 font-semibold leading-6">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 삭제·비공개 요청 흐름 */}
      <section aria-labelledby="removal-title" className="mt-16 rounded-3xl border border-jade/30 bg-jade/5 px-6 py-8 sm:px-10 md:py-10">
        <div className="flex items-center gap-2 text-jade-ink">
          <LuEyeOff aria-hidden className="size-5" />
          <p className="text-sm font-semibold">{en ? "Are you a victim, family member or someone involved?" : "피해자·가족·당사자이신가요?"}</p>
        </div>
        <h2 id="removal-title" className="mt-2 text-xl font-semibold tracking-tight md:text-2xl">{en ? "How we handle removal requests" : "삭제·비공개 요청은 이렇게 처리합니다"}</h2>
        <ol className="relative mt-8 grid gap-6 md:grid-cols-3 md:gap-4">
          <span aria-hidden className="absolute left-[19px] top-10 hidden h-px w-[calc(100%-38px)] bg-jade/30 md:block" />
          {steps.map((step, i) => (
            <li key={step.title} className="relative flex gap-4 md:flex-col md:gap-3">
              <span className="relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-jade/40 bg-background font-mono text-sm font-bold text-jade-ink">
                {i + 1}
              </span>
              <div>
                <h3 className="font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm leading-6 text-muted">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/contact?kind=removal"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-jade-deep px-5 text-sm font-semibold text-white transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jade-ink"
          >
            {en ? "Request removal" : "삭제·비공개 요청하기"}
            <LuArrowRight aria-hidden className="size-4" />
          </Link>
          <Link
            href="/contact?kind=correction"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-5 text-sm font-semibold text-foreground transition-colors hover:border-foreground/40"
          >
            {en ? "Report a mistake" : "잘못된 내용 알리기"}
          </Link>
        </div>
      </section>

      <p className="mt-10 text-center text-xs leading-6 text-subtle">
        {en ? "If you've seen a missing person or have a tip about a crime, contact the police directly, not this site (112, or 182 for missing persons in South Korea)." : "실종자를 보셨거나 사건 제보가 있다면 이 사이트가 아니라 경찰(112, 실종 182)에 바로 알려 주세요."}
        <br />
        {en ? "We keep refining these principles and update this page when they change." : "이 원칙은 운영하면서 계속 다듬으며, 바뀌면 이 페이지에 반영합니다."}
      </p>
    </main>
  );
}
