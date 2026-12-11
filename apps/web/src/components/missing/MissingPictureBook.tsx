"use client";

import { retryPhoto } from "@/lib/missing/photo";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LuArrowRight, LuSearch } from "react-icons/lu";
import { GARDEN_PATHS, gardenPathOf, type GardenPathKey } from "@/lib/missing/garden-paths";
import { formatMissingDate, groupByRegion, regionLabel } from "@/lib/missing/regions";
import type { MissingSummary } from "@/lib/missing/types";
import { GardenIntro } from "./GardenIntro";
import { WindBurst, burstAt, type Burst } from "./WindBurst";
import { NoPhoto } from "./NoPhoto";
import { MissingCard } from "./MissingCard";
import { RegionPicker } from "./RegionPicker";
import { useGardenLanterns } from "./useGardenLanterns";
import { todayMissing } from "@/lib/missing/today";
import "./garden.css";
import "./garden-v2.css";
import { useT } from "@/i18n/client";


const TONE: Record<GardenPathKey, string> = Object.fromEntries(GARDEN_PATHS.map(p => [p.key, p.signTone])) as Record<GardenPathKey, string>;

function Pinwheel() {
  return (
    <svg width="22" height="25" viewBox="0 0 40 46" aria-hidden="true">
      <path d="m20 19 1 26" stroke="currentColor" strokeWidth="2.5" opacity=".55" />
      <g className="gp-rotor">{["#d98a6c", "#e6bd62", "#7fae94", "#8fa8c4"].map((fill, i) => <path key={fill} d="M20 19 5 14 11 3Z" transform={`rotate(${i * 90} 20 19)`} fill={fill} />)}<circle cx="20" cy="19" r="2.2" fill="#fff4d2" /></g>
    </svg>
  );
}

function Polaroid({ person, remembered, onRemember, onSelect }: { person: MissingSummary; remembered: boolean; onRemember: (el: Element | null) => void; onSelect: () => void }) {
  const { t, locale } = useT();
  const [failed, setFailed] = useState(false);
  const photo = person.thumbUrl && !failed;
  const year = formatMissingDate(person.missingDate, locale);
  const place = regionLabel(person.region, locale).split(" · ").pop();
  const from = person.missingDate ? Number(person.missingDate.slice(0, 4)) : NaN;
  const waited = Number.isFinite(from) ? new Date().getFullYear() - from : 0;
  return (
    <article className="gp-card" style={{ "--tone": TONE[gardenPathOf(person)] } as React.CSSProperties}>
      <span className="gp-tab" aria-hidden="true" />
      <button type="button" className="gp-photo" onClick={onSelect} aria-label={t.garden.openPerson(person.name)}>
        {waited > 0 && <span className="gp-waited" aria-hidden="true">{locale === "en" ? `${waited} yrs waiting` : `기다린 지 ${waited}년`}</span>}
        {photo
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={person.thumbUrl!} alt={t.person.publicPhotoAlt(person.name)} loading="lazy" referrerPolicy="no-referrer" onError={retryPhoto(() => setFailed(true))} />
          : <NoPhoto name={person.name} failed={failed} />}
      </button>
      <div className="gp-cap">
        <h3 className="font-display">{person.name}</h3>
        <p className="gp-when">{[year, place].filter(Boolean).join(", ")}</p>
        {person.lastSeenPlace && <p className="gp-place">{person.lastSeenPlace}</p>}
      </div>
      <div className="gp-actions">
        <button type="button" className="gp-remember" aria-pressed={remembered} onClick={e => onRemember(e.currentTarget.closest(".gp-card"))}><Pinwheel />{remembered ? t.garden.remembering : t.garden.remember}</button>
        <button type="button" className="gp-detail" onClick={onSelect}>{t.garden.tip} <LuArrowRight aria-hidden="true" /></button>
      </div>
    </article>
  );
}

const MEMORY_KEY = "wishwind-wall-memories-v1";
/** 카드가 열렸을 때 뒤를 덮는 막과 아이폰 위·아래 막대 색 (사이트 낮·밤과 같은 바탕) */
const veilColor = () => (document.documentElement.dataset.theme === "dark" ? "#0e201e" : "#f7f2e9");
const PAGE = 8;

/**
 * 실종자들의 정원: 첫머리(제목·인원 수·바람개비 들판·오늘의 세 분) → 네 갈래 길 고르기 → 폴라로이드 벽.
 * 다른 방들과 같은 틀(PageShell)과 색(딥 보태니컬 틸 / 종이 크림)을 씀.
 */
export function MissingPictureBook() {
  const { t, locale } = useT();
  const lights = useGardenLanterns(false);
  const [path, setPath] = useState<GardenPathKey | "all">("all");
  const [region, setRegion] = useState("");
  const [query, setQuery] = useState("");
  const [limits, setLimits] = useState<Record<string, number>>({});
  const [memory, setMemory] = useState<string[]>([]);
  const [notice, setNotice] = useState<{ text: string; n: number } | null>(null);

  useEffect(() => {
    const f = requestAnimationFrame(() => {
      try { const ids: unknown = JSON.parse(localStorage.getItem(MEMORY_KEY) ?? "[]"); if (Array.isArray(ids)) setMemory(ids.filter((x): x is string => typeof x === "string")); } catch { /* 기억 목록은 없어도 됨 */ }
    });
    return () => cancelAnimationFrame(f);
  }, []);
  // 카드가 열려 있는 동안 뒤 페이지가 같이 스크롤되지 않게 고정 (아이폰은 overflow만으론 안 막혀 body를 제자리에 고정)
  const open = !!lights.selected;
  useEffect(() => {
    if (!open) return;
    const y = window.scrollY;
    const body = document.body.style;
    const prev = { position: body.position, top: body.top, width: body.width, overflow: document.documentElement.style.overflow };
    const html = document.documentElement;
    html.style.overflow = "hidden";
    body.position = "fixed"; body.top = `-${y}px`; body.width = "100%";
    // 아이폰(Safari·앱 안 브라우저)은 위·아래 막대를 페이지 바탕색 하나로 칠함.
    // 그래서 카드가 열린 동안 뒤를 어둡게 덮지 않고 크림색 종이 막으로 덮어, 위 막대·뒤 막·카드·아래 막대가 모두 한 색으로 이어지게 함
    html.dataset.gardenSheet = "1";
    const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    const before = { bg: html.style.backgroundColor, image: html.style.backgroundImage, metas: metas.map(m => m.content) };
    const VEIL = veilColor();
    html.style.backgroundColor = VEIL;
    html.style.backgroundImage = "none";
    metas.forEach(m => { m.content = VEIL; });
    return () => {
      body.position = prev.position; body.top = prev.top; body.width = prev.width;
      html.style.overflow = prev.overflow;
      html.style.backgroundColor = before.bg; html.style.backgroundImage = before.image;
      metas.forEach((m, i) => { m.content = before.metas[i]; });
      delete html.dataset.gardenSheet;
      window.scrollTo(0, y);
    };
  }, [open]);
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(null), 2800); return () => clearTimeout(t); }, [notice]);

  const choices = useMemo(() => groupByRegion(lights.people, locale), [lights.people, locale]);
  const q = query.trim().toLowerCase();
  // 사진이 공개된 분이 먼저 보이게 (그 안에서는 원래 순서 유지)
  const lanes = useMemo(() => lights.grouped.map(rows => rows
    .filter(p => (!region || p.region === region) && [p.name, p.lastSeenPlace, regionLabel(p.region), regionLabel(p.region, "en")].join(" ").toLowerCase().includes(q))
    .slice().sort((a, b) => (a.thumbUrl ? 0 : 1) - (b.thumbUrl ? 0 : 1))), [lights.grouped, region, q]);

  // 바람 브리핑과 같은 오늘의 인물을 고름
  const today = useMemo(() => todayMissing(lights.people, lights.day), [lights.people, lights.day]);

  const [burst, setBurst] = useState<Burst | null>(null);
  const clearBurst = useCallback(() => setBurst(null), []);
  const remember = (id: string, el?: Element | null) => {
    const p = lights.people.find(x => x.id === id);
    setBurst(burstAt(el ?? null, t.garden.windNotice(p?.name ?? "")));
    if (!memory.includes(id)) { const next = [...memory, id]; setMemory(next); try { localStorage.setItem(MEMORY_KEY, JSON.stringify(next)); } catch { /* 저장이 막혀도 계속 볼 수 있음 */ } }
    setNotice(n => ({ text: t.garden.windNotice(p?.name ?? ""), n: (n?.n ?? 0) + 1 }));
  };
  const reset = () => setLimits({});
  const total = lanes.reduce((n, s) => n + s.length, 0);
  const shown = GARDEN_PATHS.map((meta, i) => ({ meta, rows: lanes[i] ?? [] })).filter(s => (path === "all" || s.meta.key === path) && s.rows.length > 0);
  const flat = shown.flatMap(s => s.rows);
  const nextPerson = flat.length > 1 ? () => { const i = flat.findIndex(p => p.id === lights.selected); lights.select(flat[(i + 1) % flat.length].id); } : undefined;
  const allCount = lights.grouped.reduce((n, s) => n + s.length, 0);
  const countOf = (key: GardenPathKey) => lights.grouped[GARDEN_PATHS.findIndex((m) => m.key === key)]?.length ?? 0;
  const pathCounts = { children: countOf("children"), waiting: countOf("waiting"), abroad: countOf("abroad") };

  return (
    <div className="gp">
      <div inert={!!lights.selected}>
        <GardenIntro total={allCount} counts={pathCounts} today={today} loading={lights.status === "loading"} onSelect={lights.select} />
      </div>

      <section id="garden-list" className="gp-inner" inert={!!lights.selected} aria-label={t.garden.listLabel}>
        <nav className="gp-paths" aria-label={t.garden.choosePath}>
          <button type="button" aria-pressed={path === "all"} onClick={() => { setPath("all"); reset(); }}>
            <span className="gp-dot gp-dot-all" aria-hidden="true" /><span className="gp-path-name">{t.garden.allPaths}</span><small>{total}</small>
          </button>
          {GARDEN_PATHS.map((meta, i) => (
            <button key={meta.key} type="button" aria-pressed={path === meta.key} onClick={() => { setPath(meta.key); reset(); }} style={{ "--tone": meta.signTone } as React.CSSProperties}>
              <span className="gp-dot" aria-hidden="true" /><span className="gp-path-name">{t.garden.paths[meta.key].name}</span><small>{lanes[i]?.length ?? 0}</small>
            </button>
          ))}
        </nav>

        <div className="gp-filters">
          <RegionPicker value={region} choices={choices} onChange={r => { setRegion(r); reset(); }} />
          <label className="gp-search"><LuSearch aria-hidden="true" /><input aria-label={t.garden.searchLabel} placeholder={t.garden.searchPlaceholder} type="search" value={query} onChange={e => { setQuery(e.target.value); reset(); }} /></label>
        </div>

        {shown.length > 0 ? shown.map(({ meta, rows }) => {
          const limit = limits[meta.key] ?? (path === "all" ? PAGE : PAGE * 2);
          return (
            <section key={meta.key} className="gp-lane" style={{ "--tone": meta.signTone } as React.CSSProperties}>
              <header>
                <h2 className="font-display">{t.garden.paths[meta.key].name}</h2>
                <p>{t.garden.paths[meta.key].note}</p>
                <span>{t.garden.people(rows.length)}</span>
              </header>
              <div className="gp-grid">
                {rows.slice(0, limit).map(p => <Polaroid key={p.id} person={p} remembered={memory.includes(p.id)} onRemember={el => remember(p.id, el)} onSelect={() => lights.select(p.id)} />)}
              </div>
              {rows.length > limit && (
                <button type="button" className="gp-more" onClick={() => setLimits(l => ({ ...l, [meta.key]: limit + PAGE * 2 }))}>
                  {t.garden.more(t.garden.paths[meta.key].name)} <small>{t.garden.moreCount(rows.length - limit)}</small>
                </button>
              )}
            </section>
          );
        }) : (
          <p role="status" className="gp-empty">
            {lights.status === "error"
              ? <>{t.garden.loadFailed} <button type="button" onClick={lights.retry}>{t.garden.retry}</button></>
              : lights.status === "loading" ? t.garden.loading : t.garden.empty}
          </p>
        )}

        <aside className="gp-call">
          <p className="font-display">{t.garden.callTitle}</p>
          <p>{t.garden.callBody}</p>
        </aside>
      </section>

      {notice && <p key={notice.n} role="status" className="gp-notice">{notice.text}</p>}
      <WindBurst burst={burst} onDone={clearBurst} />
      {lights.selected && <>
        <div className="gp-veil fixed inset-0 z-40" onClick={lights.close} />
        <MissingCard id={lights.selected} key={lights.selected} preview={lights.people.find(p => p.id === lights.selected)} regionLabel={regionLabel(lights.people.find(p => p.id === lights.selected)?.region ?? "", locale)} onClose={lights.close} onNext={nextPerson} onViewed={lights.remember} onLighting={lights.updateLighting} onSupported={name => setNotice(n => ({ text: t.garden.windNotice(name), n: (n?.n ?? 0) + 1 }))} />
      </>}
    </div>
  );
}
