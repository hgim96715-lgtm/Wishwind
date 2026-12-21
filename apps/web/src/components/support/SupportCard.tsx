import Image from "next/image";
import { LuHeart } from "react-icons/lu";
import { SUPPORT_URL, SUPPORT_URL_KO } from "@/lib/site";

const COPY = {
  ko: {
    title: "기록이 오래 남을 수 있도록",
    page: "위시윈드의 모든 기록은 누구나 무료로 읽을 수 있게 열어두고 있어요. 보내주신 응원은 홈페이지 운영과 기록 보관에 쓰입니다.",
    case: "이 기록이 마음에 남았다면, 위시윈드가 다음 기록도 이어갈 수 있도록 작은 바람을 보내주세요.",
    cta: "위시윈드 응원하기",
    mascot: "기록 책을 안고 있는 바라몽",
  },
  en: {
    title: "So these records can stay",
    page: "Every record on Wishwind is open for anyone to read, for free. Your support goes to running the site and keeping the records safe.",
    case: "If this record stayed with you, send a little wind so Wishwind can keep the next one going.",
    cta: "Support Wishwind",
    mascot: "Baramong holding a record book",
  },
} as const;

/** 종이 위에 그린 작은 바람개비 (장식) */
function Pinwheel({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className}>
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M24 24 24 8c6 0 9 3.6 9 8s-3 8-9 8Z" />
        <path d="M24 24 40 24c0 6-3.6 9-8 9s-8-3-8-9Z" />
        <path d="M24 24 24 40c-6 0-9-3.6-9-8s3-8 9-8Z" />
        <path d="M24 24 8 24c0-6 3.6-9 8-9s8 3 8 9Z" />
        <path d="M24 24v16" strokeLinecap="round" />
      </g>
      <circle cx="24" cy="24" r="2.2" fill="currentColor" />
    </svg>
  );
}

/**
 * 응원(후원) 카드. 사건 기록 끝·홈 아래·'우리가 기록하는 이유' 끝에 둠.
 * 후원 주소가 없는 언어(영어는 환경변수)에서는 아무것도 그리지 않음
 */
export function SupportCard({
  lang,
  variant = "page",
  className = "",
}: {
  lang: "ko" | "en";
  /** case: 사건 기록 끝에 붙는 문구, page: 홈·소개 페이지 아래 */
  variant?: "page" | "case";
  className?: string;
}) {
  const en = lang === "en";
  const url = en ? SUPPORT_URL : SUPPORT_URL_KO;
  if (!url) return null;
  const c = COPY[en ? "en" : "ko"];

  return (
    <aside
      aria-labelledby="ww-support-title"
      className={`relative overflow-hidden rounded-3xl border border-line bg-paper px-6 py-7 sm:px-8 ${className}`}
    >
      <Pinwheel className="pointer-events-none absolute -right-3 -top-4 size-24 text-brand/20 sm:size-28" />
      <div className="relative flex items-start gap-4 sm:gap-5">
        {variant === "page" && (
          <Image
            src="/images/brand/baramong-detective.png"
            alt={c.mascot}
            width={96}
            height={114}
            className="hidden h-auto w-16 shrink-0 select-none sm:block"
          />
        )}
        <div className="min-w-0">
          <p id="ww-support-title" className="font-display text-lg font-extrabold leading-snug break-keep sm:text-xl">
            {c.title}
          </p>
          <p className="mt-2 max-w-prose text-sm leading-6 text-muted break-keep">
            {variant === "case" ? c.case : c.page}
          </p>
          <a
            href={url}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <LuHeart aria-hidden className="size-4" />
            {c.cta}
          </a>
        </div>
      </div>
    </aside>
  );
}
