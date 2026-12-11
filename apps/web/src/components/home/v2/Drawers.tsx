"use client";

import Link from "@/i18n/Link";
import { useEffect, useRef, useState } from "react";
import { LuArrowRight } from "react-icons/lu";
import { caseLabels, caseStamp } from "@/lib/cases/labels";
import type { Country } from "@/lib/cases/types";
import type { HomeCase } from "./data";

type Key = Country | "ALL";
const KEYS: { key: Key; ko: string; en: string; code: string }[] = [
  { key: "KR", ko: "한국", en: "Korea", code: "KR" },
  { key: "US", ko: "미국", en: "USA", code: "US" },
  { key: "JP", ko: "일본", en: "Japan", code: "JP" },
  { key: "GB", ko: "영국", en: "UK", code: "GB" },
  { key: "OTHER", ko: "기타", en: "Other", code: "OTHER" },
  { key: "ALL", ko: "전체", en: "All", code: "ALL" },
];
const TAB: Record<Key, string> = { KR: "#c67b5c", US: "#7f99b2", JP: "#d3a654", GB: "#76a487", OTHER: "#b9975b", CN: "#b9975b", ALL: "#b9975b" };

/**
 * 나라별 사건 서랍: 칩을 누르면 바로 아래 서류철 카드들이 미끄러지듯 바뀌어 펼쳐짐.
 * 가운데로 온 서류철(또는 누른 서류철)은 안의 종이가 살짝 위로 빠져나옴
 */
export function Drawers({ drawers, lang }: { drawers: Record<Key, HomeCase[]>; lang: "ko" | "en" }) {
  const en = lang === "en";
  const L = caseLabels(lang);
  const available = KEYS.filter((k) => (drawers[k.key]?.length ?? 0) > 0);
  const [active, setActive] = useState<Key>(available[0]?.key ?? "ALL");
  const [enterKey, setEnterKey] = useState(0);
  const row = useRef<HTMLDivElement>(null);
  const items = drawers[active] ?? [];

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    el.scrollTo({ left: 0 });
    const cards = [...el.querySelectorAll<HTMLElement>(".hv2-folder")];
    // 가로 줄 안에서 거의 다 보이는 서류철에 data-focus (한 번에 한두 장)
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.toggleAttribute("data-focus", e.intersectionRatio > 0.92);
    }, { root: el, threshold: [0.5, 0.92, 1] });
    // 줄 자체가 화면 가운데쯤 왔을 때만 종이를 빼냄
    let onScreen = false;
    const outer = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      el.toggleAttribute("data-onscreen", onScreen);
      if (onScreen) cards.forEach((c) => io.observe(c)); else { io.disconnect(); cards.forEach((c) => c.removeAttribute("data-focus")); }
    }, { rootMargin: "-30% 0px -30% 0px" });
    outer.observe(el);
    return () => { io.disconnect(); outer.disconnect(); };
  }, [active]);

  const choose = (k: Key) => { if (k === active) return; setActive(k); setEnterKey((v) => v + 1); };
  const moreHref = active === "ALL" ? "/cases" : `/cases?country=${active}`;

  return (
    <section className="hv2-section" aria-labelledby="hv2-drawers-title">
      <div className="hv2-reveal">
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
      <div ref={row} key={active} className="hv2-files" data-enter={enterKey > 0 || undefined} role="list" aria-live="polite">
        {items.map((c, n) => {
          const stamp = caseStamp(c, lang);
          return (
            <Link
              key={c.slug}
              role="listitem"
              href={`/cases?file=${encodeURIComponent(c.slug)}`}
              className="hv2-folder"
              style={{ ["--tab" as string]: TAB[c.country] ?? TAB.ALL, ["--n" as string]: n }}
              onPointerDown={(e) => e.currentTarget.setAttribute("data-focus", "")}
            >
              <span className="hv2-folder__tab">
                <span>{c.year ?? "—"}</span>
                <span aria-hidden>·</span>
                <span>{L.country[c.country]}</span>
              </span>
              <span className="hv2-folder__body">
                <span className="hv2-folder__paper">
                  <span className="hv2-stamp" style={{ color: stamp.color }}>{stamp.label}</span>
                  <span className="mt-0.5 block text-[0.68rem] font-semibold text-[color:var(--ink-faint)]">{L.category[c.category]}</span>
                  <span className="hv2-folder__sum">{c.summary}</span>
                </span>
                <span className="hv2-folder__front">
                  <span className="hv2-folder__title">{c.title}</span>
                  {c.location && <span className="hv2-folder__meta line-clamp-1">{c.location}</span>}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
      <Link href={moreHref} className="hv2-more">{en ? "Open the whole cabinet" : "사건 기록실에서 모두 보기"} <LuArrowRight aria-hidden /></Link>
    </section>
  );
}
