"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LuMapPin, LuWind, LuX } from "react-icons/lu";
import { WEATHER_LABEL } from "@/lib/weather/types";
import { NoPhoto } from "./NoPhoto";
import { sunTimes, useGardenPlace, type GardenPlace } from "./useGardenPlace";
import { HomeLogo } from "@/components/common/HomeLogo";
import { regionLabel } from "@/lib/missing/regions";
import { DEV_GARDEN_TIME_KEY } from "./dev-garden-time";
import { phaseAt, type GardenPhase } from "./garden/expo-environment";
import type { MissingSummary } from "@/lib/missing/types";

/** 같은 값이면 늘 같은 배치가 나오는 작은 난수 (서버·클라이언트 어긋남 없음) */
function seeded(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

/** 보는 사람 기기의 지금 시각(소수 시간). ?time=19 로 미리 보기, 개발 모드에선 DEV 메뉴 시각 */
function localHour() {
  const forced = Number(new URLSearchParams(location.search).get("time") ?? NaN);
  if (Number.isFinite(forced)) return forced;
  if (process.env.NODE_ENV === "development") {
    try { const dev = Number(localStorage.getItem(DEV_GARDEN_TIME_KEY) ?? NaN); if (Number.isFinite(dev)) return dev; } catch { /* 실제 시각 사용 */ }
  }
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
}

/** 내 위치가 있으면 그곳의 해 뜨는·지는 시각으로, 없으면 기본 시간표로 시간대를 정함 */
function phaseFor(h: number, place: GardenPlace | null): GardenPhase {
  const sun = place ? sunTimes(place) : null;
  if (!sun) return phaseAt(h);
  const x = ((h % 24) + 24) % 24;
  if (x >= sun.rise - 0.5 && x < sun.rise + 2.5) return "morning";
  if (x >= sun.rise + 2.5 && x < sun.set - 1.3) return "day";
  if (x >= sun.set - 1.3 && x < sun.set + 0.8) return "sunset";
  return "night";
}

const PHASE_LINE: Record<GardenPhase, string> = {
  morning: "정원에 아침이 왔어요",
  day: "정원은 지금 한낮이에요",
  sunset: "정원에 노을이 지고 있어요",
  night: "정원에도 밤이 왔어요",
};

function clockLabel(h: number) {
  const hh = Math.floor(((h % 24) + 24) % 24), mm = Math.floor((h % 1) * 60);
  return `${hh < 12 ? "오전" : "오후"} ${hh % 12 || 12}:${String(mm).padStart(2, "0")}`;
}

const BLADES = ["#d98a6c", "#e6bd62", "#7fae94", "#8fa8c4"];

interface Wheel { x: number; y: number; s: number; turn: number; tone: number }

/** 언덕 위에 줄지어 꽂힌 바람개비 들판: 뒤쪽은 작고 흐리게, 앞쪽은 크게 */
function makeField(): Wheel[] {
  const rand = seeded(20261204);
  const rows = [
    { y: 352, s: 0.34, n: 16 },
    { y: 392, s: 0.46, n: 13 },
    { y: 440, s: 0.6, n: 10 },
    { y: 500, s: 0.78, n: 8 },
    { y: 568, s: 1, n: 6 },
  ];
  const out: Wheel[] = [];
  rows.forEach(row => {
    for (let i = 0; i < row.n; i++) {
      const slot = 1440 / row.n;
      const x = slot * i + slot * (0.2 + rand() * 0.6);
      // 바라몽이 서는 자리(앞줄 한가운데)는 비워 둠: 어떤 화면 너비에서도 가운데는 늘 보임
      if (row.y >= 440 && x > 560 && x < 890) continue;
      out.push({ x, y: row.y + (rand() - 0.5) * 18, s: row.s * (0.85 + rand() * 0.3), turn: rand() * 90, tone: Math.floor(rand() * 4) });
    }
  });
  // 바라몽 양옆에 바람개비를 몇 개 꽂아 둠 (폰에서도 바라몽 곁에 바람개비가 보이게)
  out.push(
    { x: 588, y: 452, s: 0.58, turn: 20, tone: 1 },
    { x: 860, y: 448, s: 0.62, turn: 50, tone: 3 },
    { x: 612, y: 530, s: 0.82, turn: 10, tone: 0 },
    { x: 836, y: 538, s: 0.86, turn: 70, tone: 2 },
  );
  return out;
}

function Pinwheel({ w, index }: { w: Wheel; index: number }) {
  const r = 32 * w.s;
  const stake = 70 * w.s;
  return (
    <g transform={`translate(${w.x} ${w.y})`} opacity={0.55 + w.s * 0.45}>
      <line x1="0" y1="0" x2="0" y2={stake} stroke="var(--pole)" strokeWidth={Math.max(1.2, 3 * w.s)} strokeLinecap="round" />
      <ellipse className="gf-lamp" cx="0" cy={stake} rx={r * 0.9} ry={r * 0.22} />
      <g className="gf-rotor" data-i={index}>
        <g transform={`rotate(${w.turn})`}>
          {[0, 1, 2, 3].map(k => (
            <path key={k} d={`M0 0 L${-r} ${-r * 0.32} L${-r * 0.55} ${-r} Z`} transform={`rotate(${k * 90})`} fill={BLADES[(w.tone + k) % 4]} />
          ))}
          <circle r={Math.max(1.4, 3.4 * w.s)} fill="var(--pin-cap)" />
        </g>
      </g>
    </g>
  );
}

/**
 * 실종자들의 정원 첫머리: 홈과 같은 수채화 하늘·언덕 위에 바람개비 들판.
 * 화면을 쓸면(마우스·손가락) 가까운 바람개비부터 빨리 돌았다가 천천히 잦아듦.
 */
export function GardenField({ total, today, loading = false, onSelect }: { total: number; today: MissingSummary[]; loading?: boolean; onSelect: (id: string) => void }) {
  const field = useMemo(() => makeField(), []);
  const box = useRef<HTMLElement>(null);
  const [winter, setWinter] = useState(false);
  const [clock, setClock] = useState<{ phase: GardenPhase; label: string } | null>(null);
  const here = useGardenPlace();
  // 사진이 안 열리는 분은 오늘의 세 분에서 빼고 다음 분을 보여 줌
  const [broken, setBroken] = useState<ReadonlySet<string>>(new Set());
  const shown = today.filter(p => !broken.has(p.id)).slice(0, 3);
  const place = here.place;

  // 정원은 사이트 낮·밤 설정 대신 보는 사람의 시각을 따름: 아침·한낮·노을·밤으로 하늘과 페이지 색이 바뀜
  useEffect(() => {
    const root = document.documentElement;
    // 사이트 낮·밤 테마도 정원 시간대에 맞춰 둠: 메뉴·도움 상자 같은 공통 화면이 밤엔 어둡게, 낮엔 밝게 한 결로 보이게.
    // 정원을 떠나면 원래 테마로 되돌림
    const original = root.dataset.theme;
    const update = () => {
      const h = localHour();
      const phase = phaseFor(h, place);
      root.dataset.gardenPhase = phase;
      root.dataset.theme = phase === "night" ? "dark" : "light";
      setClock({ phase, label: clockLabel(h) });
      setWinter(new Date().getMonth() === 11);
    };
    const f = requestAnimationFrame(update);
    const timer = setInterval(update, 60_000);
    document.addEventListener("visibilitychange", update);
    return () => { cancelAnimationFrame(f); clearInterval(timer); document.removeEventListener("visibilitychange", update); delete root.dataset.gardenPhase; if (original) root.dataset.theme = original; else delete root.dataset.theme; };
  }, [place]);
  const sky = here.weather && here.weather !== "clear" ? here.weather : undefined;

  // 아이폰 주소창, 위아래로 당겼을 때 드러나는 바탕까지 지금 정원 하늘(위)·땅(아래) 색으로 맞춤
  const probe = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = probe.current;
    if (!el || !clock) return;
    const f = requestAnimationFrame(() => {
      if (document.documentElement.dataset.gardenSheet) return; // 카드가 열려 있는 동안엔 카드 쪽 색을 둠
      const css = getComputedStyle(el);
      const top = css.color, ground = css.backgroundColor;
      const root = document.documentElement.style;
      // 문서 바탕은 땅 색. 하늘 색은 문서 맨 위 한 화면 반 높이에만 깔아 둠
      // (html 바탕 그림은 화면 크기 단위로 반복되므로 반드시 no-repeat: 반복되면 페이지 아래에서도 하늘 색이 비쳐 주소창이 그 색이 됨)
      root.backgroundColor = ground;
      root.backgroundImage = `linear-gradient(${top}, ${top})`;
      root.backgroundRepeat = "no-repeat";
      root.backgroundSize = "100% 50vh";
      root.backgroundPosition = "top";
      // iOS 26 Safari는 theme-color 대신 화면 위·아래 가장자리에 붙은 고정 요소의 바탕색으로 상태 표시줄·주소창을 칠함
      root.setProperty("--edge-top", top);
      root.setProperty("--edge-bottom", ground);
      // 위 상태 표시줄은 theme-color(하늘 색), 아래 주소창은 페이지 바탕(땅 색)을 보고 칠해짐
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach(m => { m.removeAttribute("media"); m.content = top; });
    });
    return () => cancelAnimationFrame(f);
  }, [clock, sky]);
  useEffect(() => () => { const root = document.documentElement.style; root.backgroundColor = ""; root.backgroundImage = ""; root.backgroundRepeat = ""; root.backgroundSize = ""; root.backgroundPosition = ""; root.removeProperty("--edge-top"); root.removeProperty("--edge-bottom"); }, []);
  const snowing = winter || sky === "snow";

  useEffect(() => {
    const root = box.current;
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rotors = [...root.querySelectorAll<SVGGElement>(".gf-rotor")];
    const anims = rotors.map((el, i) => el.animate([{ rotate: "0deg" }, { rotate: "360deg" }], { duration: 5200 + (i % 7) * 600, iterations: Infinity }));
    const speed = rotors.map(() => 1);
    let centers: { x: number; y: number }[] = [];
    const measure = () => { centers = rotors.map(el => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }); };
    measure();
    let last: { x: number; y: number; t: number } | null = null;
    let frame = 0;
    const tick = () => {
      let moving = false;
      speed.forEach((v, i) => {
        const next = 1 + (v - 1) * 0.96;
        speed[i] = next;
        if (Math.abs(next - v) > 0.002) { anims[i].updatePlaybackRate(next); moving = true; }
      });
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const blow = (e: PointerEvent) => {
      const now = performance.now();
      const gust = last ? Math.min(1, Math.hypot(e.clientX - last.x, e.clientY - last.y) / Math.max(16, now - last.t) / 1.6) : 0.3;
      last = { x: e.clientX, y: e.clientY, t: now };
      centers.forEach((c, i) => {
        const d = Math.hypot(c.x - e.clientX, c.y - e.clientY);
        const push = Math.max(0, 1 - d / 320) * (2 + gust * 9);
        if (1 + push > speed[i]) speed[i] = 1 + push;
      });
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const visible = new IntersectionObserver(([entry]) => anims.forEach(a => (entry.isIntersecting ? a.play() : a.pause())));
    visible.observe(root);
    root.addEventListener("pointermove", blow);
    addEventListener("resize", measure);
    addEventListener("scroll", measure, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      visible.disconnect();
      anims.forEach(a => a.cancel());
      root.removeEventListener("pointermove", blow);
      removeEventListener("resize", measure);
      removeEventListener("scroll", measure);
    };
  }, []);

  return (
    <section ref={box} className="gf" data-winter={winter || undefined} data-sky={sky} aria-labelledby="garden-title">
      <svg className="gf-land" viewBox="0 0 1440 640" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <filter id="gf-bleed"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="14" /></filter>
        </defs>
        <g filter="url(#gf-bleed)">
          <path d="M-20 330 C 200 280 420 300 640 332 S 1040 372 1260 318 S 1420 296 1460 304 V640 H-20 Z" fill="var(--hill-back)" />
          <path d="M-20 420 C 240 384 460 396 700 428 S 1120 452 1460 404 V640 H-20 Z" fill="var(--hill-mid)" />
          <path d="M-20 520 C 280 492 560 506 820 526 S 1240 540 1460 508 V640 H-20 Z" fill="var(--ground)" />
          {winter && <g className="gf-snowcap" fill="none" strokeLinecap="round">
          <path d="M-20 334 C 200 284 420 304 640 336 S 1040 376 1260 322 S 1420 300 1460 308" />
          <path d="M-20 424 C 240 388 460 400 700 432 S 1120 456 1460 408" />
        </g>}
        </g>
        {field.map((w, i) => <Pinwheel key={i} w={w} index={i} />)}
        <ellipse cx="722" cy="588" rx="46" ry="8" className="gf-baramong-shadow" />
        <image className="gf-baramong" href={winter ? "/images/winter-garden/baramong.webp" : "/images/rooms/missing-character.webp"} x="660" y="464" width="124" height="124" />
      </svg>
      <span ref={probe} className="gf-probe" aria-hidden="true" />
      <span className="gf-edge gf-edge-top" aria-hidden="true" />
      <span className="gf-edge gf-edge-bottom" aria-hidden="true" />
      <div className="gf-stars" aria-hidden="true" />
      {snowing && <div className="gf-snow" aria-hidden="true" />}
      {sky === "rain" && <div className="gf-rain" aria-hidden="true" />}

      <div className="gf-inner">
        <div className="gf-copy">
          <div className="hidden md:block"><HomeLogo /></div>
          <h1 id="garden-title" className="font-display">실종자들의 정원</h1>
          <p className="gf-lead">
            {total > 0 ? <>지금 <b>{total.toLocaleString("ko-KR")}분</b>이 집으로 돌아오기를 기다리고 있어요.</> : "집으로 돌아오기를 기다리는 분들이 있어요."}
            {" "}얼굴을 한 번 더 보고, 기억해 주세요.
          </p>
          <p className="gf-meta">
            {clock && <span className="gf-clock">{place ? "내 위치 " : ""}{clock.label}{here.weather && here.weather !== "clear" ? `, ${WEATHER_LABEL[here.weather]}` : ""} · {PHASE_LINE[clock.phase]}</span>}
            {place
              ? <button type="button" className="gf-place" onClick={here.clear} aria-label="내 위치 끄기"><LuMapPin aria-hidden="true" />내 위치 켜짐<LuX aria-hidden="true" /></button>
              : <button type="button" className="gf-place" onClick={() => void here.ask()} disabled={here.busy}><LuMapPin aria-hidden="true" />{here.busy ? "위치 확인 중…" : "내 위치 하늘로 보기"}</button>}
            <span className="gf-hint"><LuWind aria-hidden="true" /> 들판을 쓸면 바람개비가 돌아요</span>
          </p>
          {here.error && <p role="status" className="gf-place-error">{here.error}</p>}
        </div>

        {(shown.length > 0 || loading) && (
          <div className="gf-today">
            <h2 className="font-display">오늘 다시 기억할 분</h2>
            <ul aria-busy={shown.length === 0 || undefined}>
              {shown.length === 0 && [0, 1, 2].map(i => (
                <li key={i} aria-hidden="true">
                  <span className="gf-card-skel"><span className="gf-tape" /><span className="gf-photo gf-skel-photo" /><strong className="font-display">&nbsp;</strong><small>&nbsp;</small></span>
                </li>
              ))}
              {shown.map(p => (
                <li key={p.id}>
                  <button type="button" onClick={() => onSelect(p.id)} aria-label={`${p.name} 님 이야기와 제보처 보기`}>
                    <span className="gf-tape" aria-hidden="true" />
                    <span className="gf-photo">
                    {p.thumbUrl
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={p.thumbUrl} alt="" referrerPolicy="no-referrer" ref={el => { if (el?.complete && el.naturalWidth) el.classList.add("is-ready"); }} onLoad={e => e.currentTarget.classList.add("is-ready")} onError={() => setBroken(b => new Set(b).add(p.id))} />
                      : <NoPhoto name={p.name} small />}
                    </span>
                    <strong className="font-display">{p.name}</strong>
                    <small>{[p.missingDate?.slice(0, 4) && `${p.missingDate.slice(0, 4)}년`, regionLabel(p.region).split(" · ").pop()].filter(Boolean).join(" · ")}</small>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

    </section>
  );
}
