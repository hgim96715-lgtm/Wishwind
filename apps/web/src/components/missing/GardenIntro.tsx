"use client";

import Image from "next/image";
import { useState } from "react";
import { LuArrowDown } from "react-icons/lu";
import { preconnect } from "react-dom";
import { retryPhoto } from "@/lib/missing/photo";
import { regionLabel } from "@/lib/missing/regions";
import type { MissingSummary } from "@/lib/missing/types";
import { useT } from "@/i18n/client";
import { NoPhoto } from "./NoPhoto";

const BLADES = ["#e3b6a0", "#f1e2b8", "#b7cfb8", "#bccbdc"];

/** 들판에 꽂힌 작은 수채 바람개비 (높이·크기·속도만 다르게) */
const FIELD = [
  { x: 6, h: 46, s: 0.62, d: 9 }, { x: 18, h: 64, s: 0.8, d: 7 }, { x: 31, h: 40, s: 0.55, d: 11 },
  { x: 72, h: 52, s: 0.7, d: 8 }, { x: 84, h: 70, s: 0.9, d: 6.5 }, { x: 95, h: 44, s: 0.58, d: 10 },
];

function SmallPinwheel({ size, dur, offset }: { size: number; dur: number; offset: number }) {
  return (
    <svg viewBox="-60 -60 120 120" width={size} height={size} className="gx-pin" style={{ animationDuration: `${dur}s`, animationDelay: `${-offset}s` }} aria-hidden>
      {BLADES.map((c, i) => (
        <g key={c} transform={`rotate(${i * 90 + offset * 7})`}>
          <path d="M0 0 L-8 -54 L50 -50 Z" fill={c} />
          <path d="M0 0 L50 -50 C 48 -28 34 -8 6 4 Z" fill={c} style={{ filter: "brightness(.86)" }} />
        </g>
      ))}
      <circle r="6" fill="#f3e6cc" />
    </svg>
  );
}

/**
 * 실종자들의 정원 첫머리 (사이트 공통 결): 제목·실제 인원 수, 바람개비 들판 위 바라몽,
 * 그리고 오늘 다시 기억할 세 분. 시간대 하늘·내 위치 기능은 뺌
 */
export function GardenIntro({ total, counts, today, loading, onSelect }: { total: number; counts: { children: number; waiting: number; abroad: number }; today: MissingSummary[]; loading: boolean; onSelect: (id: string) => void }) {
  const { t, locale } = useT();
  const en = locale === "en";
  preconnect("https://www.fbi.gov");
  preconnect("https://www.safe182.go.kr");
  const [broken, setBroken] = useState<Set<string>>(new Set());
  const shown = today.slice(0, 3);
  const fmt = (n: number) => n.toLocaleString(en ? "en-US" : "ko-KR");
  const stats = [
    [total, en ? "People still awaited" : "돌아오기를 기다리는 분"],
    [counts.waiting, en ? "Waiting 10+ years" : "10년 넘게 기다리는 분"],
    [counts.children, en ? "Went missing as children" : "어린 나이에 실종된 분"],
  ] as const;
  return (
    <section className="gx-hero" aria-labelledby="gx-title">
      <div className="gx-copy">
        <p className="hv2-eyebrow">Garden of the Missing</p>
        <h1 id="gx-title" className="gx-title">{t.garden.title}</h1>
        <p className="gx-lede">{total > 0 ? t.garden.leadCount(fmt(total)) : t.garden.leadEmpty} {t.garden.leadTail}</p>
        <dl className="hv2-stats gx-stats">
          {stats.map(([n, label]) => (
            <div key={label} className="hv2-stat">
              <dt className="sr-only">{label}</dt>
              <dd>
                <span className="hv2-stat__n">{loading && n === 0 ? "—" : fmt(n)}</span>
                <span className="hv2-stat__l" aria-hidden>{label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="gx-field" aria-hidden>
        <span className="gx-field__glow" />
        <svg className="gx-field__wind" viewBox="0 0 600 200" preserveAspectRatio="none">
          <path d="M0 120 C 90 70 170 150 260 110 S 420 60 600 96" />
          <path d="M40 160 C 140 130 220 186 320 150 S 470 130 590 150" />
        </svg>
        {FIELD.map((f, i) => (
          <span key={i} className="gx-stick" style={{ left: `${f.x}%`, height: `${f.h}%` }}>
            <SmallPinwheel size={Math.round(56 * f.s)} dur={f.d} offset={i * 1.7} />
          </span>
        ))}
        <Image src="/images/rooms/missing-character.webp" alt="" width={256} height={256} className="gx-baramong" priority />
        <span className="gx-hill" />
      </div>

      {(shown.length > 0 || loading) && (
        <div className="gx-today">
          <h2 className="gx-today__h">{t.garden.today}</h2>
          <ul aria-busy={shown.length === 0 || undefined}>
            {shown.length === 0 && [0, 1, 2].map((i) => <li key={i} aria-hidden><span className="gx-pol gx-pol--skel"><span className="gx-pol__photo" /></span></li>)}
            {shown.map((p) => (
              <li key={p.id}>
                <button type="button" className="gx-pol" onClick={() => onSelect(p.id)} aria-label={t.garden.openPerson(p.name)}>
                  <span className="gx-pol__tab" aria-hidden />
                  <span className="gx-pol__photo">
                    {p.thumbUrl && !broken.has(p.id)
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={p.thumbUrl} alt="" fetchPriority="high" referrerPolicy="no-referrer" onError={retryPhoto(() => setBroken((b) => new Set(b).add(p.id)))} />
                      : <NoPhoto name={p.name} failed={broken.has(p.id)} small />}
                  </span>
                  <strong>{p.name}</strong>
                  <small>{[p.missingDate?.slice(0, 4) && `${p.missingDate.slice(0, 4)}${t.garden.yearSuffix}`, regionLabel(p.region, locale).split(" · ").pop()].filter(Boolean).join(" · ")}</small>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <a href="#garden-list" className="gx-down">{en ? "Walk the garden paths" : "정원 길 걸어 보기"} <LuArrowDown aria-hidden /></a>
    </section>
  );
}
