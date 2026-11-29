"use client";

import { useEffect, useRef, useState } from "react";
import { LuArrowRight, LuWind } from "react-icons/lu";
import { GARDEN_PATHS } from "@/lib/missing/garden-paths";
import { formatMissingDate, regionLabel } from "@/lib/missing/regions";
import type { MissingSummary } from "@/lib/missing/types";
import { MissingCard } from "./MissingCard";
import { useGardenLanterns } from "./useGardenLanterns";
import "./wind-walk.css";

/**
 * 바람 부는 산책길: 옆으로 걸으며(가로 스크롤) 울타리에 걸린 카드를 만남.
 * - 카드는 처음부터 얼굴·이름·날짜가 보이고, 누르면 뒤집혀 자세한 내용과 제보처가 나옴
 * - 걷는 속도만큼 바람이 불어 카드가 기울고 앞쪽 바람개비가 빨리 돎 (3D 없이 transform만 사용)
 * - "기억하기"를 누른 카드에는 내 리본이 묶여 다음에 와도 보임
 */
const MEMORY_KEY = "wishwind-wall-memories-v1";
const PAGE = 10;
type Light = "morning" | "day" | "sunset" | "night";
const BACKDROP: Record<Light, string> = { morning: "/garden/garden-morning.jpg", day: "/garden/garden-day.jpg", sunset: "/garden/garden-sunset.jpg", night: "/garden/garden-night.jpg" };
const lightAt = (h: number): Light => (h >= 6 && h < 10 ? "morning" : h >= 10 && h < 17 ? "day" : h >= 17 && h < 20 ? "sunset" : "night");

function Pinwheel({ colors }: { colors: string[] }) {
  return (
    <svg viewBox="0 0 40 120" aria-hidden="true">
      <path d="M20 20 L21 118" stroke="#9b7650" strokeWidth="2.6" strokeLinecap="round" />
      <g className="ww-rotor">
        {colors.map((fill, i) => <path key={i} d="M20 20 4 15 11 3Z" transform={`rotate(${i * 90} 20 20)`} fill={fill} stroke="#6a5a45" strokeWidth=".8" />)}
        <circle cx="20" cy="20" r="2.4" fill="#fff3c4" stroke="#6a5a45" strokeWidth=".8" />
      </g>
    </svg>
  );
}

function WallCard({ person, tone, remembered, featured, onRemember, onDetail }: { person: MissingSummary; tone: string; remembered: boolean; featured?: boolean; onRemember: () => void; onDetail: () => void }) {
  const [flipped, setFlipped] = useState(false);
  const [failed, setFailed] = useState(false);
  const place = person.lastSeenPlace ?? regionLabel(person.region);
  return (
    <li className={`ww-hang${featured ? " ww-featured" : ""}`} style={{ "--tone": tone } as React.CSSProperties}>
      <span className="ww-string" aria-hidden="true" />
      <div className={`ww-card${flipped ? " is-flipped" : ""}`}>
        <button type="button" className="ww-face ww-front" aria-pressed={flipped} aria-label={`${person.name} 카드 뒤집기`} onClick={() => setFlipped(true)} tabIndex={flipped ? -1 : 0}>
          {featured && <span className="ww-today"><LuWind aria-hidden="true" /> 오늘 바람이 데려온 분</span>}
          <span className="ww-photo">
            {person.thumbUrl && !failed ? <img src={person.thumbUrl} alt="" loading={featured ? "eager" : "lazy"} referrerPolicy="no-referrer" onError={() => setFailed(true)} /> : <span>공개된 사진 없음</span>}
          </span>
          <span className="ww-name">{person.name}</span>
          <span className="ww-meta">{formatMissingDate(person.missingDate)}</span>
          <span className="ww-meta">{place}</span>
        </button>
        <div className="ww-face ww-back" aria-hidden={!flipped}>
          <p className="ww-name">{person.name}</p>
          <dl>
            <dt>실종일</dt><dd>{formatMissingDate(person.missingDate)}</dd>
            {person.ageAtMissing !== null && <><dt>당시 나이</dt><dd>{person.ageAtMissing}세</dd></>}
            <dt>장소</dt><dd>{place}</dd>
          </dl>
          {person.appearance && <p className="ww-traits">{person.appearance}</p>}
          <div className="ww-back-actions">
            <button type="button" className="ww-primary" onClick={onDetail} tabIndex={flipped ? 0 : -1}>상세·제보처 <LuArrowRight aria-hidden="true" /></button>
            <button type="button" aria-pressed={remembered} onClick={onRemember} tabIndex={flipped ? 0 : -1}>{remembered ? "리본 묶음" : "기억하기"}</button>
            <button type="button" className="ww-turn" onClick={() => setFlipped(false)} tabIndex={flipped ? 0 : -1}>앞면</button>
          </div>
        </div>
        {remembered && <span className="ww-ribbon" aria-label="내가 기억한 분" />}
      </div>
    </li>
  );
}

export function MissingWindWalk() {
  const lights = useGardenLanterns(false);
  const track = useRef<HTMLDivElement>(null);
  const far = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [light, setLight] = useState<Light>("day");
  const [memory, setMemory] = useState<string[]>([]);
  const [shown, setShown] = useState([PAGE, PAGE, PAGE, PAGE]);
  const [zone, setZone] = useState(-1);

  useEffect(() => {
    try {
      const ids: unknown = JSON.parse(localStorage.getItem(MEMORY_KEY) ?? "[]");
      if (Array.isArray(ids)) setMemory(ids.filter((x): x is string => typeof x === "string"));
    } catch { /* 저장소를 못 써도 걷기는 됨 */ }
    const update = () => setLight(lightAt(new Date().getHours()));
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, []);

  // 걷기: 가로 스크롤 위치로 배경을 천천히, 앞 풀숲을 빠르게 옮기고, 속도만큼 바람을 일으킴
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = el.scrollLeft, lastT = performance.now(), wind = 0, spin = 0, raf = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { el.scrollLeft += e.deltaY; e.preventDefault(); }
    };
    const frame = (t: number) => {
      const x = el.scrollLeft;
      const dt = Math.max(1, t - lastT);
      const v = (x - last) / dt; // px/ms, 방향 포함
      last = x; lastT = t;
      wind += (clamp(v * 0.6, -1, 1) - wind) * 0.08;
      spin += (0.6 + Math.abs(wind) * 14) * (still ? 0 : 1);
      const max = Math.max(1, el.scrollWidth - el.clientWidth);
      const p = x / max;
      if (far.current) far.current.style.transform = `translate3d(${(-p * (far.current.scrollWidth - innerWidth)).toFixed(1)}px,0,0)`;
      if (front.current) front.current.style.transform = `translate3d(${(-(x * 1.25) % 600).toFixed(1)}px,0,0)`;
      root.current?.style.setProperty("--wind", wind.toFixed(3));
      root.current?.style.setProperty("--spin", `${(spin % 360).toFixed(1)}deg`);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => { cancelAnimationFrame(raf); el.removeEventListener("wheel", onWheel); };
  }, []);

  // 지금 걷고 있는 길 이름을 아래 길 표시에 반영
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) setZone(Number((e.target as HTMLElement).dataset.zone));
    }, { root: el, threshold: 0.35 });
    el.querySelectorAll("[data-zone]").forEach(n => io.observe(n));
    return () => io.disconnect();
  }, [lights.status]);

  const remember = (id: string) => {
    const next = memory.includes(id) ? memory.filter(x => x !== id) : [...memory, id];
    setMemory(next);
    try { localStorage.setItem(MEMORY_KEY, JSON.stringify(next)); } catch { /* 무시 */ }
  };
  const goZone = (i: number) => track.current?.querySelector<HTMLElement>(`[data-zone="${i}"]`)?.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
  const groups = lights.grouped;
  const featured = groups.flat()[0];
  const card = (p: MissingSummary, tone: string, isFeatured = false) => (
    <WallCard key={p.id} person={p} tone={tone} featured={isFeatured} remembered={memory.includes(p.id)} onRemember={() => remember(p.id)} onDetail={() => lights.select(p.id)} />
  );
  const flowers = Array.from({ length: 6 }, (_, i) => i);
  const palettes = [["#dd9980", "#e8c479", "#8db5a3", "#b3a6c6"], ["#e8c479", "#8db5a3", "#dd9980", "#9cc3e0"], ["#b3a6c6", "#dd9980", "#e8c479", "#8db5a3"]];

  return (
    <div ref={root} className="ww" data-light={light}>
      <div className="ww-far" ref={far} aria-hidden="true"><img src={BACKDROP[light]} alt="" /></div>
      <div className="ww-haze" aria-hidden="true" />

      <header className="ww-head" inert={!!lights.selected}>
        <h1>실종자들의 정원</h1>
        <p>옆으로 걸으며 한 분씩 만나 보세요. 카드를 누르면 뒤집혀요.</p>
      </header>

      <div ref={track} className="ww-track" tabIndex={0} aria-label="정원 산책길. 옆으로 넘겨 걸어요" inert={!!lights.selected}>
        <ul className="ww-fence">
          <li className="ww-gate" aria-hidden="true"><span>천천히 걸으며<br />기억해 주세요</span></li>
          {featured && card(featured, "#e2b35c", true)}
          {GARDEN_PATHS.map((path, zi) => {
            const rows = (groups[zi] ?? []).filter(p => p.id !== featured?.id);
            if (!rows.length) return null;
            return [
              <li key={path.key} className="ww-sign" data-zone={zi} style={{ "--tone": path.signTone } as React.CSSProperties}>
                <span className="ww-sign-board"><strong>{path.name}</strong><small>{path.mood}</small><em>{rows.length}분</em></span>
              </li>,
              ...rows.slice(0, shown[zi]).map(p => card(p, path.signTone)),
              rows.length > shown[zi] ? (
                <li key={`${path.key}-more`} className="ww-more"><button type="button" onClick={() => setShown(s => s.map((n, i) => (i === zi ? n + PAGE : n)))}>이 길을 더 걷기</button></li>
              ) : null,
            ];
          })}
          {lights.status !== "ready" && <li className="ww-status" role="status">{lights.status === "error" ? <button type="button" onClick={lights.retry}>다시 불러오기</button> : "정원을 여는 중…"}</li>}
          <li className="ww-end" aria-hidden="true" />
        </ul>
      </div>

      <div className="ww-front" aria-hidden="true">
        <div ref={front} className="ww-front-strip">
          {[0, 1, 2, 3].map(k => (
            <div key={k} className="ww-tile">
              {flowers.map(i => <span key={i} className={`ww-bloom b${i}`} />)}
              <span className="ww-pin p0"><Pinwheel colors={palettes[k % 3]} /></span>
              <span className="ww-pin p1"><Pinwheel colors={palettes[(k + 1) % 3]} /></span>
            </div>
          ))}
        </div>
      </div>

      <nav className="ww-paths" aria-label="길 바로 가기" inert={!!lights.selected}>
        {GARDEN_PATHS.map((path, i) => <button key={path.key} type="button" aria-current={zone === i ? "location" : undefined} style={{ "--tone": path.signTone } as React.CSSProperties} onClick={() => goZone(i)}>{path.name}</button>)}
      </nav>

      {lights.selected && (
        <>
          <div className="fixed inset-0 z-40 bg-black/30" onClick={lights.close} />
          <MissingCard id={lights.selected} key={lights.selected} regionLabel={regionLabel(lights.people.find(p => p.id === lights.selected)?.region ?? "")} onClose={lights.close} onViewed={lights.remember} onLighting={lights.updateLighting} />
        </>
      )}
    </div>
  );
}

function clamp(v: number, a: number, b: number) {
  return Math.min(b, Math.max(a, v));
}
