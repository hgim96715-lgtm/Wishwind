"use client";

import Image from "next/image";
import Link from "@/i18n/Link";
import { useState } from "react";
import { LuArrowRight } from "react-icons/lu";
import { caseLabels, caseStamp } from "@/lib/cases/labels";
import type { Country } from "@/lib/cases/types";
import type { HomeCase } from "./data";
import { CaseFileLink } from "@/components/cases/CaseFileLink";

type Key = Country | "ALL";
const KEYS: { key: Key; ko: string; en: string; code: string }[] = [
  { key: "KR", ko: "한국", en: "Korea", code: "KR" },
  { key: "US", ko: "미국", en: "USA", code: "US" },
  { key: "JP", ko: "일본", en: "Japan", code: "JP" },
  { key: "GB", ko: "영국", en: "UK", code: "GB" },
  { key: "OTHER", ko: "기타", en: "Other", code: "OTHER" },
  { key: "ALL", ko: "전체", en: "All", code: "ALL" },
];
const TAB: Record<Key, string> = { KR: "#d9a08a", US: "#a9bfd6", JP: "#e9d39e", GB: "#a9c9b5", OTHER: "#d8c29a", CN: "#d8c29a", ALL: "#d8c29a" };

/**
 * 나라별 사건 서랍: 크림 종이 서류철을 겹쳐 쌓고, 탭을 누르면 그 서류철이 앞으로 펼쳐짐.
 * 맨 위 탭 모서리에 바라몽이 앉아 이 서랍의 실제 기록 건수를 알려 줌. 홈은 대표 4~5건만
 */
export function Drawers({ drawers, counts, lang }: { drawers: Record<Key, HomeCase[]>; counts: Record<Key, number>; lang: "ko" | "en" }) {
  const en = lang === "en";
  const L = caseLabels(lang);
  const available = KEYS.filter((k) => (drawers[k.key]?.length ?? 0) > 0);
  const [active, setActive] = useState<Key>(available[0]?.key ?? "ALL");
  const [open, setOpen] = useState(0);
  const items = (drawers[active] ?? []).slice(0, 5);
  const meta = KEYS.find((k) => k.key === active);
  const name = en ? meta?.en : meta?.ko;
  const total = counts[active] ?? items.length;

  const choose = (k: Key) => { if (k === active) return; setActive(k); setOpen(0); };
  const moreHref = active === "ALL" ? "/cases" : `/cases?country=${active}`;

  return (
    <section className="hv2-section" aria-labelledby="hv2-drawers-title">
      <div className="hv2-reveal" data-trail>
        <p className="hv2-eyebrow">The world archive</p>
        <h2 id="hv2-drawers-title" className="hv2-h2 mt-3">{en ? "Case drawers by country" : "나라별 사건 서랍"}</h2>
        <p className="hv2-lead">{en ? "Open a drawer and pull out a file." : "서랍을 열고, 서류철 하나를 꺼내 보세요."}</p>
      </div>
      <div className="hv2-chips" role="group" aria-label={en ? "Choose a country" : "나라 고르기"}>
        {available.map((k) => (
          <button key={k.key} type="button" className="hv2-chip" aria-pressed={k.key === active} onClick={() => choose(k.key)}>
            {en ? k.en : k.ko} <small>{k.code}</small>
          </button>
        ))}
      </div>

      <div className="hv2-cab" key={active}>
        <div className="hv2-cab__guide" aria-live="polite">
          <span className="hv2-cab__bubble">
            {en
              ? active === "ALL" ? `${total} files in the cabinet` : `${total} files in the ${name} drawer`
              : active === "ALL" ? `캐비닛에 기록 ${total}건이 있어요` : `${name} 서랍엔 기록 ${total}건이 있어요`}
          </span>
          <Image src="/images/brand/baramong-detective.png" alt="" width={96} height={114} className="hv2-cab__mascot" />
        </div>
        <ol className="hv2-cab__stack">
          {items.map((c, i) => {
            const stamp = caseStamp(c, lang);
            const isOpen = i === open;
            return (
              <li key={c.slug} className="hv2-cab__file" data-open={isOpen || undefined} style={{ ["--tab" as string]: TAB[c.country] ?? TAB.ALL, ["--i" as string]: i, ["--row" as string]: i + 1, ["--rows" as string]: items.length }}>
                <button type="button" className="hv2-cab__tab" aria-expanded={isOpen} aria-controls={`hv2-file-${c.slug}`} onClick={() => setOpen(i)}>
                  <span className="hv2-cab__no">FILE {String(i + 1).padStart(2, "0")}</span>
                  <span className="hv2-cab__title">{c.title}</span>
                  <span className="hv2-cab__yr">{c.year ?? "—"}</span>
                </button>
                <div id={`hv2-file-${c.slug}`} className="hv2-cab__sheet" hidden={!isOpen}>
                  <div className="hv2-cab__paper">
                    <span className="hv2-stamp" style={{ color: stamp.color }}>{stamp.label}</span>
                    <h3 className="hv2-cab__ptitle">{c.title}</h3>
                    <p className="hv2-cab__meta">{L.category[c.category]} · {L.country[c.country]}{c.location ? ` · ${c.location}` : ""}</p>
                    <p className="hv2-cab__sum">{c.summary}</p>
                    <CaseFileLink slug={c.slug} className="hv2-cab__go">
                      {en ? "Open the case file" : "사건 기록 펼쳐 보기"} <LuArrowRight aria-hidden />
                    </CaseFileLink>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <Link href={moreHref} className="hv2-pull">
        <span className="hv2-pull__handle" aria-hidden />
        <span className="hv2-pull__text">
          <strong>{en ? (active === "ALL" ? "Open the whole cabinet" : `Open the ${name} drawer`) : active === "ALL" ? "캐비닛 전체 열어 보기" : `${name} 서랍 끝까지 열어 보기`}</strong>
          <small>{en ? `All ${total} files` : `기록 ${total}건 모두 보기`}</small>
        </span>
        <span className="hv2-pull__go" aria-hidden><LuArrowRight /></span>
      </Link>
    </section>
  );
}
