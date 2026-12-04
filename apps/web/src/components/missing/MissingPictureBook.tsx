"use client";

import { useEffect, useMemo, useState } from "react";
import { LuArrowRight, LuSearch } from "react-icons/lu";
import { GARDEN_PATHS, gardenPathOf, type GardenPathKey } from "@/lib/missing/garden-paths";
import { formatMissingDate, groupByRegion, regionLabel } from "@/lib/missing/regions";
import type { MissingSummary } from "@/lib/missing/types";
import { GardenField } from "./GardenField";
import { NoPhoto } from "./NoPhoto";
import { MissingCard } from "./MissingCard";
import { RegionPicker } from "./RegionPicker";
import { useGardenLanterns } from "./useGardenLanterns";
import "./garden.css";

/** 길 이름 아래 한 줄: 어떤 분들이 이 길에 있는지 */
const PATH_NOTE: Record<GardenPathKey, string> = {
  children: "어린 나이에 실종된 분들",
  village: "실종된 어른과 어르신",
  waiting: "10년 넘게 기다리고 있는 분들",
  abroad: "해외 공개 자료 속 분들",
};

const TONE: Record<GardenPathKey, string> = Object.fromEntries(GARDEN_PATHS.map(p => [p.key, p.signTone])) as Record<GardenPathKey, string>;

function Pinwheel() {
  return (
    <svg width="22" height="25" viewBox="0 0 40 46" aria-hidden="true">
      <path d="m20 19 1 26" stroke="currentColor" strokeWidth="2.5" opacity=".55" />
      <g className="gp-rotor">{["#d98a6c", "#e6bd62", "#7fae94", "#8fa8c4"].map((fill, i) => <path key={fill} d="M20 19 5 14 11 3Z" transform={`rotate(${i * 90} 20 19)`} fill={fill} />)}<circle cx="20" cy="19" r="2.2" fill="#fff4d2" /></g>
    </svg>
  );
}

function Polaroid({ person, remembered, onRemember, onSelect }: { person: MissingSummary; remembered: boolean; onRemember: () => void; onSelect: () => void }) {
  const [failed, setFailed] = useState(false);
  const photo = person.thumbUrl && !failed;
  const year = formatMissingDate(person.missingDate);
  const place = regionLabel(person.region).split(" · ").pop();
  return (
    <article className="gp-card" style={{ "--tone": TONE[gardenPathOf(person)] } as React.CSSProperties}>
      <span className="gp-tape" aria-hidden="true" />
      <button type="button" className="gp-photo" onClick={onSelect} aria-label={`${person.name} 님 이야기와 제보처 보기`}>
        {photo
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={person.thumbUrl!} alt={`${person.name} 님 공개 사진`} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
          : <NoPhoto name={person.name} failed={failed} />}
      </button>
      <div className="gp-cap">
        <h3 className="font-display">{person.name}</h3>
        <p className="gp-when">{[year, place].filter(Boolean).join(", ")}</p>
        {person.lastSeenPlace && <p className="gp-place">{person.lastSeenPlace}</p>}
      </div>
      <div className="gp-actions">
        <button type="button" className="gp-remember" aria-pressed={remembered} onClick={onRemember}><Pinwheel />{remembered ? "기억하는 중" : "기억하기"}</button>
        <button type="button" className="gp-detail" onClick={onSelect}>제보처 <LuArrowRight aria-hidden="true" /></button>
      </div>
    </article>
  );
}

const MEMORY_KEY = "wishwind-wall-memories-v1";
const PAGE = 8;

/**
 * 실종자들의 정원: 수채화 바람개비 들판(첫머리) → 네 갈래 길 고르기 → 폴라로이드 벽.
 * 색은 사이트 전체 .home-scene 토큰을 써서 낮·밤이 다른 방들과 같은 결로 바뀜.
 */
export function MissingPictureBook() {
  const lights = useGardenLanterns(false);
  const [path, setPath] = useState<GardenPathKey | "all">("all");
  const [region, setRegion] = useState("");
  const [query, setQuery] = useState("");
  const [limits, setLimits] = useState<Record<string, number>>({});
  const [memory, setMemory] = useState<string[]>([]);
  const [day, setDay] = useState(0);
  const [notice, setNotice] = useState<{ text: string; n: number } | null>(null);

  useEffect(() => {
    const f = requestAnimationFrame(() => {
      setDay(Math.floor(Date.now() / 86_400_000));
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
    // 아이폰: 아래 주소창은 페이지 바탕색, 위 상태 표시줄은 theme-color로 칠해짐.
    // 카드가 열린 동안 아래는 카드 종이 색, 위는 뒤를 어둡게 덮은 색으로 맞춰 카드 밑·위가 따로 놀지 않게 함
    html.dataset.gardenSheet = "1";
    const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    const before = { bg: html.style.backgroundColor, image: html.style.backgroundImage, metas: metas.map(m => m.content) };
    html.style.backgroundColor = "#fbf6ea";
    html.style.backgroundImage = "none";
    const dim = (c: string) => {
      const hex = c.trim().match(/^#([0-9a-f]{6})$/i);
      const n = hex ? [0, 2, 4].map(i => parseInt(hex[1].slice(i, i + 2), 16)) : c.match(/\d+(\.\d+)?/g)?.slice(0, 3).map(Number);
      return n && n.length === 3 ? `rgb(${n.map(v => Math.round(v * 0.7)).join(",")})` : c;
    };
    metas.forEach(m => { m.content = dim(m.content); });
    const edge = { top: html.style.getPropertyValue("--edge-top"), bottom: html.style.getPropertyValue("--edge-bottom") };
    if (edge.top) html.style.setProperty("--edge-top", dim(edge.top));
    html.style.setProperty("--edge-bottom", "#fbf6ea");
    return () => {
      body.position = prev.position; body.top = prev.top; body.width = prev.width;
      html.style.overflow = prev.overflow;
      html.style.backgroundColor = before.bg; html.style.backgroundImage = before.image;
      metas.forEach((m, i) => { m.content = before.metas[i]; });
      if (edge.top) html.style.setProperty("--edge-top", edge.top);
      if (edge.bottom) html.style.setProperty("--edge-bottom", edge.bottom);
      delete html.dataset.gardenSheet;
      window.scrollTo(0, y);
    };
  }, [open]);
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(null), 2800); return () => clearTimeout(t); }, [notice]);

  const choices = useMemo(() => groupByRegion(lights.people), [lights.people]);
  const q = query.trim().toLowerCase();
  // 사진이 공개된 분이 먼저 보이게 (그 안에서는 원래 순서 유지)
  const lanes = useMemo(() => lights.grouped.map(rows => rows
    .filter(p => (!region || p.region === region) && [p.name, p.lastSeenPlace, regionLabel(p.region)].join(" ").toLowerCase().includes(q))
    .slice().sort((a, b) => (a.thumbUrl ? 0 : 1) - (b.thumbUrl ? 0 : 1))), [lights.grouped, region, q]);

  // 오늘 다시 기억할 세 분: 네 길을 번갈아 사진이 있는 분을 날마다 다르게 고름 (사진이 안 열릴 때를 대비해 후보를 넉넉히)
  const today = useMemo(() => {
    const withPhoto = lights.grouped.map(rows => rows.filter(p => p.thumbUrl));
    const picks: MissingSummary[] = [];
    for (let k = 0; picks.length < 8 && k < 32; k++) {
      const lane = withPhoto[(day + k) % Math.max(withPhoto.length, 1)] ?? [];
      if (!lane.length) continue;
      const p = lane[(day * 7 + k) % lane.length];
      if (!picks.some(x => x.id === p.id)) picks.push(p);
    }
    return picks;
  }, [lights.grouped, day]);

  const remember = (id: string) => {
    const p = lights.people.find(x => x.id === id);
    if (!memory.includes(id)) { const next = [...memory, id]; setMemory(next); try { localStorage.setItem(MEMORY_KEY, JSON.stringify(next)); } catch { /* 저장이 막혀도 계속 볼 수 있음 */ } }
    setNotice(n => ({ text: `${p?.name ?? ""}님의 바람개비가 힘차게 돌아가요`, n: (n?.n ?? 0) + 1 }));
  };
  const reset = () => setLimits({});
  const total = lanes.reduce((n, s) => n + s.length, 0);
  const shown = GARDEN_PATHS.map((meta, i) => ({ meta, rows: lanes[i] ?? [] })).filter(s => (path === "all" || s.meta.key === path) && s.rows.length > 0);
  const flat = shown.flatMap(s => s.rows);
  const nextPerson = flat.length > 1 ? () => { const i = flat.findIndex(p => p.id === lights.selected); lights.select(flat[(i + 1) % flat.length].id); } : undefined;
  const allCount = lights.grouped.reduce((n, s) => n + s.length, 0);

  return (
    <div className="gp garden-theme-scope">
      <div inert={!!lights.selected}>
        <GardenField total={allCount} today={today} loading={lights.status === "loading"} onSelect={lights.select} />
      </div>

      <section id="garden-list" className="gp-inner" inert={!!lights.selected} aria-label="기다리는 분들">
        <nav className="gp-paths" aria-label="길 고르기">
          <button type="button" aria-pressed={path === "all"} onClick={() => { setPath("all"); reset(); }}>
            <span className="gp-dot gp-dot-all" aria-hidden="true" /><span className="gp-path-name">모든 길</span><small>{total}</small>
          </button>
          {GARDEN_PATHS.map((meta, i) => (
            <button key={meta.key} type="button" aria-pressed={path === meta.key} onClick={() => { setPath(meta.key); reset(); }} style={{ "--tone": meta.signTone } as React.CSSProperties}>
              <span className="gp-dot" aria-hidden="true" /><span className="gp-path-name">{meta.name}</span><small>{lanes[i]?.length ?? 0}</small>
            </button>
          ))}
        </nav>

        <div className="gp-filters">
          <RegionPicker value={region} choices={choices} onChange={r => { setRegion(r); reset(); }} />
          <label className="gp-search"><LuSearch aria-hidden="true" /><input aria-label="이름 또는 장소 찾기" placeholder="이름 또는 장소" type="search" value={query} onChange={e => { setQuery(e.target.value); reset(); }} /></label>
        </div>

        {shown.length > 0 ? shown.map(({ meta, rows }) => {
          const limit = limits[meta.key] ?? (path === "all" ? PAGE : PAGE * 2);
          return (
            <section key={meta.key} className="gp-lane" style={{ "--tone": meta.signTone } as React.CSSProperties}>
              <header>
                <h2 className="font-display">{meta.name}</h2>
                <p>{PATH_NOTE[meta.key]}</p>
                <span>{rows.length}분</span>
              </header>
              <div className="gp-grid">
                {rows.slice(0, limit).map(p => <Polaroid key={p.id} person={p} remembered={memory.includes(p.id)} onRemember={() => remember(p.id)} onSelect={() => lights.select(p.id)} />)}
              </div>
              {rows.length > limit && (
                <button type="button" className="gp-more" onClick={() => setLimits(l => ({ ...l, [meta.key]: limit + PAGE * 2 }))}>
                  {meta.name} 더 보기 <small>{rows.length - limit}분 더</small>
                </button>
              )}
            </section>
          );
        }) : (
          <p role="status" className="gp-empty">
            {lights.status === "error"
              ? <>목록을 불러오지 못했어요. <button type="button" onClick={lights.retry}>다시 불러오기</button></>
              : lights.status === "loading" ? "기다리는 분들을 불러오는 중이에요." : "조건에 맞는 분이 없어요. 지역이나 검색어를 바꿔 보세요."}
          </p>
        )}

        <aside className="gp-call">
          <p className="font-display">혹시 본 분이 있나요?</p>
          <p>실종 신고·제보는 <a href="tel:182">182</a>, 긴급할 때는 <a href="tel:112">112</a>로 알려 주세요. 해외 자료 속 분은 카드 안의 공식 제보처로 연결돼요.</p>
        </aside>
      </section>

      {notice && <p key={notice.n} role="status" className="gp-notice">{notice.text}</p>}
      {lights.selected && <>
        <div className="fixed inset-0 z-40 bg-black/30" onClick={lights.close} />
        <MissingCard id={lights.selected} key={lights.selected} preview={lights.people.find(p => p.id === lights.selected)} regionLabel={regionLabel(lights.people.find(p => p.id === lights.selected)?.region ?? "")} onClose={lights.close} onNext={nextPerson} onViewed={lights.remember} onLighting={lights.updateLighting} onSupported={name => setNotice(n => ({ text: `${name}님의 바람개비가 힘차게 돌아가요`, n: (n?.n ?? 0) + 1 }))} />
      </>}
    </div>
  );
}
