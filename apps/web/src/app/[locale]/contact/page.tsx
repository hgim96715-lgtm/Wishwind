import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/i18n/Link";
import { HomeLogo } from "@/components/common/HomeLogo";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { Suspense } from "react";
import { ContactForm } from "@/components/briefing/ContactForm";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getT();
  return locale === "en"
    ? pageMeta(locale, "/contact", { title: "Contact us", description: "Send corrections, removal requests, questions or feedback about the site." })
    : pageMeta(locale, "/contact", { title: "문의·의견 보내기", description: "잘못된 내용 정정, 삭제·비공개 요청, 궁금한 점, 사이트에 바라는 점을 남겨 주세요." });
}

export default async function ContactPage({ searchParams }: PageProps<"/[locale]/contact">) {
  const { locale } = await getT();
  const en = locale === "en";
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-6 md:py-16">
      <MobileSiteHeader />
      <div className="hidden md:block"><HomeLogo /></div>
      <div className="mt-2 flex items-center gap-4 md:mt-10">
        <Image src="/images/rooms/contact-character.webp" alt="" width={256} height={256} priority unoptimized className="size-16 shrink-0 object-contain sm:size-20" />
        <div>
          <p className="font-mono text-[0.6875rem] uppercase tracking-[0.2em] text-subtle">Tip Line</p>
          <h1 className="text-3xl font-semibold tracking-tight">{en ? "Contact us" : "문의·의견 보내기"}</h1>
        </div>
      </div>
      <p className="mt-4 text-muted">
        {en
          ? "If you've found something wrong in a case file, or have a question or suggestion, let us know. We don't collect names or contact details. You can check our reply on this page."
          : "사건 기록에서 틀린 부분을 찾았거나, 궁금한 점이나 바라는 점이 있다면 알려 주세요. 이름이나 연락처는 받지 않습니다. 답변은 이 페이지에서 확인할 수 있습니다."}
      </p>
      <p className="mt-2 text-sm text-subtle">
        {en
          ? "If you've seen a missing person or have a tip about a crime, contact the police directly instead: 112 or 182 for missing persons in South Korea, or the official tip line on each card."
          : "실종자를 보셨거나 사건 제보가 있다면 이곳보다 경찰(112, 실종 182)에 바로 알려 주세요."}
      </p>
      <p className="mt-2 text-sm text-subtle">
        {en ? <>How we record cases and handle requests is set out in{" "}
        <Link href="/principles" className="font-semibold text-jade-ink hover:text-foreground">our principles</Link>.</> : <>어떤 기준으로 기록하고, 요청을 어떻게 처리하는지는{" "}
        <Link href="/principles" className="font-semibold text-jade-ink hover:text-foreground">운영 원칙</Link>에 정리해 두었습니다.</>}
      </p>
      <Suspense fallback={<div className="mt-8 h-64 animate-pulse rounded-xl bg-line/50" />}>
        {searchParams.then((sp) => (
          <ContactForm
            initialCase={typeof sp.case === "string" ? sp.case : ""}
            initialKind={sp.kind === "removal" ? "REMOVAL" : sp.kind === "correction" ? "CORRECTION" : undefined}
          />
        ))}
      </Suspense>
    </main>
  );
}
