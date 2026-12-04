"use client";

import { useState, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { regionLabel } from "@/lib/missing/regions";
import type { Briefing } from "@/lib/briefing/api";
import { MissingShare } from "@/components/missing/MissingShare";

type MissingItem = Briefing["missing"][number];

const dateFmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
});
const formatMissingDate = (iso: string | null) =>
  iso ? dateFmt.format(new Date(iso)) : null;

function pickRandom(arr: MissingItem[], exclude: number): number {
  if (arr.length <= 1) return 0;
  let next: number;
  do { next = Math.floor(Math.random() * arr.length); } while (next === exclude);
  return next;
}

export function NewMissingCard({ missing }: { missing: MissingItem[] }) {
  const [idx, setIdx] = useState(0);
  const [failedImage, setFailedImage] = useState<string | null>(null);

  const next = useCallback(() => {
    setIdx((cur) => pickRandom(missing, cur));
  }, [missing]);

  if (missing.length === 0) return null;

  const person = missing[idx % missing.length];
  const regionText = regionLabel(person.region);
  const dateText = formatMissingDate(person.missingDate);

  return (
    <section aria-labelledby="missing-today-title" className="relative min-w-0 overflow-hidden rounded-3xl bg-surface">
      {/* 위: 연한 정원빛 바탕에 사진을 폴라로이드처럼 붙여 둠 (작은 원본 사진도 흐려 보이지 않는 크기) */}
      <div className="relative flex items-end justify-center overflow-hidden bg-[linear-gradient(180deg,var(--jade-wash),transparent)] px-6 pb-2 pt-12">
        <p id="missing-today-title" className="absolute left-5 top-4 flex items-center gap-2 text-xs font-semibold">
          <span aria-hidden className="size-2 rounded-full bg-[#4fae9f]" />
          오늘 기억해 주세요
        </p>
        <svg aria-hidden viewBox="0 0 40 40" className="absolute right-6 top-10 size-9 opacity-80">
          {["#e0805c", "#4fae9f", "#e3b04f", "#6f97cf"].map((c, i) => (
            <path key={c} d="M20 20 L20 3 L32 8 Z" fill={c} transform={`rotate(${i * 90} 20 20)`} />
          ))}
        </svg>
        <div aria-live="polite" className="-rotate-2 rounded-sm bg-[#fbf8f1] p-2 pb-6 shadow-[0_14px_28px_-12px_rgb(10_14_32/0.5)]">
          {person.thumbUrl && failedImage !== person.id ? (
            <div className="relative overflow-hidden bg-[#e9e4da]" style={{ width: 120, height: 150 }}>
              <Image
                src={person.thumbUrl}
                alt={`${person.name}님 사진`}
                fill
                sizes="120px"
                className="object-cover object-center"
                unoptimized
                onError={() => setFailedImage(person.id)}
              />
            </div>
          ) : (
            <div className="flex items-center justify-center bg-[#e9e4da] text-[#6b655d]" style={{ width: 120, height: 150 }}>
              <span className="px-1 text-center text-xs">사진 없음</span>
            </div>
          )}
        </div>
      </div>

      <div className="px-6 pb-6 pt-4 text-center">
        <p className="break-words text-2xl font-extrabold tracking-tight [overflow-wrap:anywhere]">{person.name}</p>
        <p className="mt-1.5 text-sm leading-6 text-muted break-keep">
          {[person.ageAtMissing != null ? `실종 당시 ${person.ageAtMissing}세` : null, regionText].filter(Boolean).join(", ")}
        </p>
        {dateText && <p className="mt-0.5 text-sm text-muted">{dateText} 실종</p>}

        <div className="mt-5 flex flex-col items-center gap-2">
          <MissingShare
            key={person.id}
            tone="site"
            person={{ id: person.id, name: person.name, source: person.source, missingDate: person.missingDate, place: regionText }}
          >
            <Link
              href={`/missing?person=${encodeURIComponent(person.id)}`}
              className="inline-flex min-h-10 items-center justify-center rounded-full bg-background px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-line"
            >
              응원 남기기
            </Link>
          </MissingShare>
          {missing.length > 1 && (
            <button type="button" onClick={next} className="mt-1 text-xs font-medium text-muted underline-offset-4 hover:text-foreground hover:underline">
              다른 분 보기
            </button>
          )}
        </div>
        <p className="mt-4 text-[11px] text-subtle">FBI·경찰청 공개 정보를 바탕으로 합니다.</p>
      </div>
    </section>
  );
}
