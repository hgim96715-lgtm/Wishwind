import Image from "next/image";
import { HomeLogo } from "@/components/common/HomeLogo";

/**
 * 방 첫머리: 홈과 같은 하늘·언덕 풍경을 낮게 깐 띠.
 * 색은 .home-scene 토큰을 그대로 써서 밝은 화면은 해 뜰 녘, 어두운 화면은 해 질 녘이 됨
 */
export function SceneBanner({
  title,
  description,
  character,
  children,
}: {
  title: string;
  description: string;
  /** /images/rooms/{character}-character.webp */
  character: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden">
      <div className="relative min-h-[22rem] bg-[linear-gradient(180deg,var(--sky-top),var(--sky-low))] md:min-h-[26rem]">
        <svg aria-hidden viewBox="0 0 1440 220" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[42%] w-full md:h-[48%]">
          <path d="M0 70 C 180 30 360 40 560 72 S 960 120 1180 70 S 1380 40 1440 52 V220 H0 Z" fill="var(--hill-back)" />
          <path d="M0 128 C 220 92 420 104 640 132 S 1040 158 1260 118 S 1420 104 1440 110 V220 H0 Z" fill="var(--hill-mid)" />
          <path d="M0 176 C 260 150 520 162 760 180 S 1180 196 1440 166 V220 H0 Z" fill="var(--ground)" />
        </svg>

        <div className="relative mx-auto max-w-5xl px-6 pb-28 pt-24 md:pb-32 md:pt-14">
          <div className="hidden md:block"><HomeLogo /></div>
          <h1 className="font-display text-[clamp(2.25rem,8vw,3.6rem)] font-extrabold leading-[1.2] tracking-[-0.02em] md:mt-12">{title}</h1>
          <p className="mt-3 max-w-[30rem] text-[0.9375rem] leading-7 text-muted break-keep md:text-[1.0625rem] md:leading-8">{description}</p>
          {children}
        </div>

        <Image
          src={`/images/rooms/${character}-character.webp`}
          alt=""
          width={256}
          height={256}
          unoptimized
          priority
          className="absolute bottom-[6%] right-[6%] h-28 w-28 object-contain drop-shadow-[0_10px_14px_rgb(10_14_32/0.25)] md:bottom-[8%] md:right-[12%] md:h-44 md:w-44"
        />
      </div>
    </section>
  );
}
