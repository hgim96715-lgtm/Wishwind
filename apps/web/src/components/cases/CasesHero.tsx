import Image from "next/image";
import { HomeLogo } from "@/components/common/HomeLogo";
import { getT } from "@/i18n/server";


/** 노란 폴리스 라인 한 줄. 같은 문구를 두 번 이어 붙여 끊김 없이 흐름 */
function Tape({ text, className, reverse = false }: { text: string; className: string; reverse?: boolean }) {
  return (
    <div aria-hidden className={`absolute left-[-10%] w-[120%] overflow-hidden bg-[#e9b949] py-1.5 shadow-[0_8px_18px_-8px_rgb(0_0_0/0.55)] ${className}`}>
      <div className={`tape-track flex w-max whitespace-nowrap text-[0.8125rem] font-black tracking-[0.08em] text-[#1c1a12] ${reverse ? "tape-track-reverse" : ""}`}>
        <span className="pr-0">{text.repeat(6)}</span>
        <span>{text.repeat(6)}</span>
      </div>
    </div>
  );
}

/** 사건 기록실 첫머리: 밤의 수사 현장. 폴리스 라인 두 줄과 돋보기를 든 바라몽 */
export async function CasesHero() {
  const { t } = await getT();
  return (
    <section className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden">
      <div className="relative min-h-[27rem] bg-[radial-gradient(120%_90%_at_75%_10%,var(--sky-low),var(--sky-top)_60%,var(--ground))] md:min-h-[31rem]">
        {/* 손전등 불빛 */}
        <div aria-hidden className="absolute right-[8%] top-[18%] size-[22rem] rounded-full bg-[radial-gradient(circle,rgb(255_240_200/0.18),transparent_65%)] md:size-[30rem]" />

        <div className="relative mx-auto max-w-5xl px-6 pb-40 pt-24 md:pb-44 md:pt-14">
          <div className="hidden md:block"><HomeLogo /></div>
          <h1 className="font-display text-[clamp(2.5rem,10vw,4.3rem)] font-extrabold leading-[1.15] tracking-[-0.02em] md:mt-12">{t.rooms.cases.title}</h1>
          <p className="mt-4 max-w-[28rem] text-[0.9375rem] leading-7 text-muted break-keep md:text-[1.0625rem] md:leading-8">
            {t.rooms.cases.description}
          </p>
        </div>

        <Image
          src="/images/rooms/cases-character.webp"
          alt=""
          width={256}
          height={256}
          unoptimized
          priority
          className="absolute bottom-24 right-[5%] z-10 h-28 w-28 object-contain drop-shadow-[0_12px_16px_rgb(0_0_0/0.35)] md:bottom-24 md:right-[12%] md:h-44 md:w-44"
        />

        <Tape text={t.rooms.cases.tape} className="bottom-16 -rotate-[4deg] md:bottom-20" />
        <Tape text={t.rooms.cases.tape} className="bottom-6 rotate-[2.5deg] opacity-95" reverse />
      </div>
    </section>
  );
}
