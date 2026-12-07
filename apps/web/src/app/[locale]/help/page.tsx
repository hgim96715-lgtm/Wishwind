import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/metadata";
import type { Locale } from "@/i18n/config";
import { COUNTRY_NAME_EN, SITUATIONS_EN, localizeContact } from "@/lib/help/contacts-en";
import Image from "next/image";
import { HomeLogo } from "@/components/common/HomeLogo";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { LuHeartHandshake, LuPhone } from "react-icons/lu";
import { ContactCard } from "@/components/help/ContactCard";
import {
  COUNTRY_NAME,
  HELP_CONTACTS,
  HELP_VERIFIED_AT,
  SITUATIONS,
  contactsFor,
  type HelpCountry,
} from "@/lib/help/contacts";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getT();
  return locale === "en"
    ? pageMeta(locale, "/help", { title: "When you need help", description: "Emergency and support numbers for South Korea, the US, the UK and Japan, grouped by situation." })
    : pageMeta(locale, "/help", { title: "도움이 필요할 때", description: "신고·상담 번호를 상황별로 모았습니다. 몰라서 도움을 못 받는 일이 없도록." });
}

const FAQ = [
  {
    q: "확실하지 않아도 신고해도 되나요?",
    a: "괜찮습니다. 학대나 실종이 의심되는 정도라도 알려 주세요. 사실인지 확인하는 일은 경찰과 전문기관이 합니다. 어떻게 해야 할지 모르겠다면 상담 번호로 먼저 물어봐도 됩니다.",
  },
  {
    q: "신고하면 어떻게 되나요?",
    a: "상황에 따라 경찰이나 전문기관이 사실을 확인하고, 필요한 보호나 지원으로 이어 줍니다. 무엇이 진행되는지는 신고한 기관에 물어보면 안내받을 수 있습니다.",
  },
  {
    q: "누가 신고했는지 알려지나요?",
    a: "신고한 사람의 정보를 보호하는 제도가 있습니다. 걱정된다면 신고하면서 기관에 물어보면 자세히 안내받을 수 있습니다.",
  },
  {
    q: "상담이나 치료를 받는 건 약한 걸까요?",
    a: "아닙니다. 몸이 아프면 병원에 가듯, 마음이 힘들 때 도움을 받는 것은 자신을 지키는 일입니다. 나를 해칠 것 같은 생각이 들거나, 누군가를 해칠까 걱정될 때도 먼저 상담해 주세요. 109는 24시간 이야기를 들어 줍니다.",
  },
];

const FAQ_EN = [
  { q: "Can I report even if I'm not sure?", a: "Yes. Even a suspicion of abuse or a disappearance is worth reporting. Police and specialist agencies are the ones who check the facts. If you're unsure what to do, you can call a counseling line first." },
  { q: "What happens after I report?", a: "Depending on the situation, police or a specialist agency checks what happened and connects people to protection or support. You can ask the agency you contacted what is being done." },
  { q: "Will people know I reported it?", a: "There are protections for people who report. If you're worried, ask the agency when you call and they'll explain." },
  { q: "Is getting counseling a sign of weakness?", a: "No. Just as you'd see a doctor when you're sick, getting help when you're struggling is a way of protecting yourself. If you're having thoughts of hurting yourself or someone else, please talk to someone first." },
];

const ABROAD: HelpCountry[] = ["US", "GB", "JP"];

/** 영어 화면: 해외 번호를 먼저(사건방의 해외 사건·FBI 실종자 자료와 맞춤), 한국 번호는 그 아래 */
function AbroadSection({ locale, open = false }: { locale: Locale; open?: boolean }) {
  const en = locale === "en";
  return (
    <section aria-labelledby="abroad-title" className={en ? "mt-8" : "mt-12"}>
      <h2 id="abroad-title" className="text-lg font-semibold">
        {en ? "Outside South Korea" : "해외에 있다면"}
      </h2>
      <p className="mt-1 text-sm text-muted">
        {en ? "Numbers for countries covered in our case room. Call them from inside that country." : "사건방에 있는 나라의 번호입니다. 그 나라 안에서 걸 수 있습니다."}
      </p>
      <div className="mt-3 space-y-2">
        {ABROAD.map((country) => {
          const list = HELP_CONTACTS.filter((c) => c.country === country);
          return (
            <details key={country} open={open && country === "US"} className="group rounded-xl border border-line bg-surface">
              <summary className="cursor-pointer list-none px-5 py-3 font-medium">
                {en ? COUNTRY_NAME_EN[country] : COUNTRY_NAME[country]} <span className="text-sm text-subtle">({en ? `${list.length}` : `${list.length}곳`})</span>
                <span className="float-right text-subtle group-open:hidden">↓</span>
                <span className="float-right hidden text-subtle group-open:inline">↑</span>
              </summary>
              <ul className="grid gap-3 px-4 pb-4 sm:grid-cols-2">
                {list.map((c) => (
                  <ContactCard key={c.id} contact={localizeContact(c, locale)} locale={locale} />
                ))}
              </ul>
            </details>
          );
        })}
      </div>
    </section>
  );
}

export default async function HelpPage() {
  const { locale } = await getT();
  const en = locale === "en";
  const faq = en ? FAQ_EN : FAQ;
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-12 pt-6 md:py-16">
      <MobileSiteHeader />
      <div className="hidden md:block"><HomeLogo /></div>

      <div className="mt-2 flex items-center gap-4 md:mt-10">
        <Image src="/images/rooms/help-character.webp" alt="" width={256} height={256} loading="eager" unoptimized className="size-16 shrink-0 object-contain sm:size-20" />
        <div className="min-w-0">
          <p className="font-mono text-[0.6875rem] uppercase tracking-[0.2em] text-subtle">Help</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{en ? "When you need help" : "도움이 필요할 때"}</h1>
        </div>
      </div>
      <p className="mt-3 leading-7 text-muted">
        {en
          ? "No one should go without help because they didn't know who to call. These are emergency and support numbers, grouped by situation. On a phone, tap a number to call."
          : "어디에 연락해야 할지 몰라서 도움을 받지 못하는 일이 없도록, 신고·상담 번호를 상황별로 모았습니다. 휴대폰에서는 번호를 누르면 바로 전화가 걸립니다."}
      </p>

      {en ? (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-[#c4473b]/30 bg-[#c4473b]/8 px-5 py-4">
          <LuPhone aria-hidden className="size-5 shrink-0 text-[#c4473b]" />
          <span>
            <span className="block font-semibold">In danger right now? Call the local emergency number.</span>
            <span className="block text-sm text-muted">
              <a href="tel:911" className="font-semibold text-foreground">911</a> in the US ·{" "}
              <a href="tel:999" className="font-semibold text-foreground">999</a> in the UK ·{" "}
              <a href="tel:112" className="font-semibold text-foreground">112</a> in South Korea
            </span>
          </span>
        </div>
      ) : (
      <a
        href="tel:112"
        className="mt-6 flex items-center gap-3 rounded-2xl border border-[#c4473b]/30 bg-[#c4473b]/8 px-5 py-4 hover:bg-[#c4473b]/12"
      >
        <LuPhone aria-hidden className="size-5 shrink-0 text-[#c4473b]" />
        <span>
          <span className="block font-semibold">지금 위험하다면 112</span>
          <span className="block text-sm text-muted">말하기 어려우면 문자 112, 또는 전화 연결 뒤 아무 숫자 버튼을 누릅니다.</span>
        </span>
      </a>
      )}

      <section className="mt-6 rounded-2xl bg-[#fbf3d9] px-6 py-6 text-center shadow-[0_1px_3px_rgb(47_44_40/0.08)]">
        <LuHeartHandshake aria-hidden className="mx-auto size-6 text-brand-fg" />
        <p className="mt-3 space-y-1 leading-7 text-foreground [word-break:keep-all] sm:leading-8">
          <span className="block">{en ? "Some people say victims share the blame." : "누군가는 피해자에게도 잘못이 있다고 말합니다."}</span>
          <span className="block">{en ? "You did nothing wrong." : "하지만 당신은 아무것도 잘못하지 않았습니다."}</span>
          <span className="block">{en ? "Reaching out for help is a brave first step, and we're behind you." : "도움을 청하는 그 첫걸음을 진심으로 응원합니다."}</span>
        </p>
      </section>

      {en && <AbroadSection locale={locale} open />}

      {en && (
        <div className="mt-12">
          <h2 className="text-xl font-semibold">In South Korea</h2>
          <p className="mt-1 text-sm text-muted">These numbers work only from inside South Korea, and many lines answer in Korean.</p>
        </div>
      )}

      <nav aria-label={en ? "Jump to a situation" : "상황 바로가기"} className="mt-8 flex flex-wrap gap-2">
        {SITUATIONS.map((s) => (
          <a
            key={s.key}
            href={`#${s.key}`}
            className="rounded-full border border-line bg-surface px-3 py-1 text-sm text-muted hover:text-foreground"
          >
            {en ? SITUATIONS_EN[s.key].title : s.title}
          </a>
        ))}
      </nav>

      <div className="mt-8 space-y-10">
        {SITUATIONS.map((s) => {
          const list = contactsFor(s.key, "KR");
          if (list.length === 0) return null;
          return (
            <section key={s.key} id={s.key} aria-labelledby={`${s.key}-title`} className="scroll-mt-6">
              <h2 id={`${s.key}-title`} className="text-lg font-semibold">
                {en ? SITUATIONS_EN[s.key].title : s.title}
              </h2>
              <p className="mt-1 text-sm text-muted">{en ? SITUATIONS_EN[s.key].lead : s.lead}</p>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {list.map((c) => (
                  // 112는 맨 위 '지금 위험해요'에 자세히 있으므로 다른 묶음에서는 짧게
                  <ContactCard key={c.id} contact={localizeContact(c, locale)} locale={locale} compact={c.id === "kr-112" && s.key !== "danger" && !en} />
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <section aria-labelledby="faq-title" className="mt-12">
        <h2 id="faq-title" className="text-lg font-semibold">
          {en ? "Common questions" : "자주 묻는 것"}
        </h2>
        <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-surface">
          {faq.map((f) => (
            <li key={f.q}>
              <details className="group px-5 py-4">
                <summary className="cursor-pointer list-none font-medium">
                  <span className="mr-2 text-subtle group-open:hidden">+</span>
                  <span className="mr-2 hidden text-subtle group-open:inline">−</span>
                  {f.q}
                </summary>
                <p className="mt-2 text-sm leading-7 text-muted">{f.a}</p>
              </details>
            </li>
          ))}
        </ul>
      </section>

      {!en && <AbroadSection locale={locale} />}

      <p className="mt-10 text-xs leading-6 text-subtle">
        {en
          ? `Numbers checked on ${HELP_VERIFIED_AT}. Tap “Check the source” under each number for the official page. If a number or its hours have changed, please let us know through Contact.`
          : <>번호 확인일 {HELP_VERIFIED_AT}. 각 번호 아래 &lsquo;출처 확인&rsquo;에서 공식 자료를 볼 수 있습니다. 운영 시간이나 번호가 바뀌었다면 문의하기로 알려 주세요.</>}
      </p>
    </main>
  );
}
