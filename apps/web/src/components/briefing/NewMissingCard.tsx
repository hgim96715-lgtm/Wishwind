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
    <section
      aria-labelledby="missing-today-title"
      className="relative flex h-full min-w-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-jade/30 bg-jade/5 px-5 py-5 text-center"
    >
      <span aria-hidden="true" className="absolute inset-x-5 top-0 h-px bg-jade/40" />
      <div aria-live="polite" className="flex w-full max-w-xs items-center justify-center gap-4 text-left">
        <div className="shrink-0">
          {person.thumbUrl && failedImage !== person.id ? (
            <div
              className="relative overflow-hidden rounded-lg border border-jade/25 bg-surface shadow-sm"
              style={{ width: 84, height: 104 }}
            >
              <Image
                src={person.thumbUrl}
                alt={`${person.name}님 사진`}
                fill
                sizes="84px"
                className="object-cover object-center"
                unoptimized
                onError={() => setFailedImage(person.id)}
              />
            </div>
          ) : (
            <div
              className="flex items-center justify-center rounded-lg border border-jade/25 bg-surface text-muted"
              style={{ width: 84, height: 104 }}
            >
              <span className="px-1 text-center text-xs">이미지 없음</span>
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col justify-center gap-1">
          <p className="break-words text-lg font-semibold leading-snug text-foreground [overflow-wrap:anywhere]">{person.name}</p>
          {person.ageAtMissing != null && (
            <p className="text-sm text-muted">실종 당시 {person.ageAtMissing}세</p>
          )}
          <p className="break-words text-sm leading-5 text-muted [overflow-wrap:anywhere]">{regionText}</p>
          {dateText && (
            <p className="text-xs text-subtle">{dateText} 실종</p>
          )}
        </div>
      </div>

      <div className="mt-4 w-full">
        <MissingShare
          key={person.id}
          tone="site"
          person={{ id: person.id, name: person.name, source: person.source, missingDate: person.missingDate, place: regionText }}
        >
          <Link
            href={`/missing?person=${encodeURIComponent(person.id)}`}
            className="inline-flex min-h-10 items-center justify-center rounded-md border border-jade/30 bg-surface px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-line/30"
          >
            자세히 보고 응원 남기기
          </Link>
          {missing.length > 1 && (
            <button
              type="button"
              onClick={next}
              className="inline-flex min-h-10 items-center justify-center gap-1 rounded-md border border-jade/30 bg-surface px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-line/30"
            >
              다른 분 보기
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
              </svg>
            </button>
          )}
        </MissingShare>
      </div>
    </section>
  );
}
