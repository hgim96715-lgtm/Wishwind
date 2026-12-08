"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { LuChevronDown } from "react-icons/lu";
import type { MissingSummary } from "@/lib/missing/types";
import type { Weather } from "@/lib/weather/types";
import { currentHour } from "./time-of-day";
import { regionLabel } from "@/lib/missing/regions";
import { phaseAt, type GardenPhase } from "./garden/expo-environment";

const Scene = dynamic(() => import("./garden/ExhibitionScene"), { ssr: false });

/**
 * 카드 화면 맨 위의 정원 입구: 3D 정원을 보기만 하는 장면으로 깔고(걷기·누르기 없음),
 * 화면 밖으로 내려가면 3D 그리기를 멈춰 카드 목록을 볼 때 폰이 뜨거워지지 않게 함.
 */
export function GardenHero({ grouped, covered = false, weather = null, onSelect }: { grouped: MissingSummary[][]; covered?: boolean; weather?: Weather | null; onSelect?: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<GardenPhase>("day");
  const [visible, setVisible] = useState(true);
  const [still, setStill] = useState(false);
  const [december, setDecember] = useState(false);
  useEffect(() => {
    // 로고를 밤엔 밝은 색으로 바꾸는 CSS(globals.css)가 이 값을 봄: 정원 하늘 시간대와 같은 기준으로 맞춤
    const update = () => { const p = phaseAt(currentHour()); setPhase(p); setDecember(new Date().getMonth() === 11); document.documentElement.dataset.expoPhase = p; };
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    // 첫 값은 다음 프레임에 맞춤 (서버 렌더와 어긋나지 않게)
    const first = requestAnimationFrame(() => { update(); setStill(media.matches); });
    const timer = setInterval(update, 60_000);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.02 });
    if (box.current) io.observe(box.current);
    return () => { cancelAnimationFrame(first); clearInterval(timer); io.disconnect(); delete document.documentElement.dataset.expoPhase; };
  }, []);
  const people = useMemo(() => grouped.flatMap((rows, garden) => rows.map(p => ({ id: p.id, lightCount: p.lightCount, garden }))), [grouped]);
  const noop = useMemo(() => () => {}, []);
  // 오늘 다시 기억할 세 분: 사진이 공개된 분들 중 날마다 다른 분이 앞에 오도록 고름 (네 길을 번갈아)
  const [day, setDay] = useState(0);
  useEffect(() => { const f = requestAnimationFrame(() => setDay(Math.floor(Date.now() / 86_400_000))); return () => cancelAnimationFrame(f); }, []);
  const today = useMemo(() => {
    const lanes = grouped.map(rows => rows.filter(p => p.thumbUrl));
    const picks: MissingSummary[] = [];
    for (let k = 0; picks.length < 3 && k < 12; k++) {
      const lane = lanes[(day + k) % Math.max(lanes.length, 1)] ?? [];
      if (!lane.length) continue;
      const p = lane[(day * 7 + k) % lane.length];
      if (!picks.some(x => x.id === p.id)) picks.push(p);
    }
    return picks;
  }, [grouped, day]);


  return (
    // 버튼(.garden-gate-actions)을 .garden-gate 밖으로 뺌: .garden-gate는 isolation:isolate라
    // 안에 있으면 z-index를 줘도 정원 모서리(시계 등) 쪽과 비교가 안 돼서, 스크롤로 버튼이
    // 시계 위로 올라와도 뒤로 보낼 수가 없었음
    <div ref={box} className="garden-gate-outer">
      <section className="garden-gate" data-phase={phase} data-winter={december || undefined} aria-label="실종자들의 정원 입구">
        <div className="garden-gate-scene">
          <Scene phase={phase} weather={weather} reducedMotion={still} paused={!visible || covered} idle={!visible || covered} december={december} people={people} boost={null} onSelect={noop} view={0} onView={noop} lockLook />
        </div>
        {december && <div className="garden-winter-decor" aria-hidden="true">
          <div className="garden-snow" />
          <Image width={800} height={800} className="garden-winter-tree-far" src="/images/winter-garden/tree.webp" alt="" />
          <Image width={800} height={800} className="garden-winter-tree" src="/images/winter-garden/tree.webp" alt="" />
          <div className="garden-winter-gifts">
            <svg viewBox="0 0 140 58" aria-hidden="true">
              <g stroke="#987865" strokeWidth="2" strokeLinejoin="round">
                <path fill="#d7988c" d="M4 28h36v25H4z"/><path fill="#efd8ac" d="M18 28h7v25h-7zM2 23h40v7H2z"/><path fill="none" d="M21 23c-13-12-17-2 0 0zm0 0c13-12 17-2 0 0z"/>
                <path fill="#a8bdaa" d="M47 19h42v34H47z"/><path fill="#f3dfb8" d="M64 19h8v34h-8zM45 14h46v7H45z"/><path fill="none" d="M68 14C54 2 49 12 68 14zm0 0c14-12 19-2 0 0z"/>
                <path fill="#d5b3a2" d="M97 32h32v21H97z"/><path fill="#f1ddbb" d="M109 32h7v21h-7zM95 27h36v7H95z"/><path fill="none" d="M112 27c-10-10-15-2 0 0zm0 0c10-10 15-2 0 0z"/>
              </g>
            </svg>
          </div>
          <span className="garden-winter-piece garden-winter-sign"><Image width={800} height={800} src="/images/winter-garden/sign.webp" alt="" /></span>
          <span className="garden-winter-piece garden-winter-snowman"><Image width={800} height={800} src="/images/winter-garden/snowman.webp" alt="" /></span>
          <span className="garden-winter-piece garden-winter-baramong"><Image width={800} height={800} src="/images/winter-garden/baramong.webp" alt="" /></span>
        </div>}
        <h1 className="sr-only">실종자들의 정원</h1>
        {today.length > 0 && <div className="gate-today">
          <p className="gate-today-label">오늘 다시 기억할 분</p>
          <ul>
            {today.map((p, i) => <li key={p.id} style={{ "--r": `${[-3, 1.5, -1][i]}deg` } as React.CSSProperties}>
              <button type="button" onClick={() => onSelect?.(p.id)} aria-label={`${p.name} 님 상세와 제보처 보기`}>
                <span className="gate-today-tape" aria-hidden="true" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.thumbUrl ?? ""} alt="" loading="eager" fetchPriority="high" referrerPolicy="no-referrer" />
                <strong>{p.name}</strong>
                <small>{p.missingDate ? p.missingDate.slice(0, 4) + "년" : ""} {regionLabel(p.region)}</small>
              </button>
            </li>)}
          </ul>
        </div>}
      </section>
      <div className="garden-gate-actions">
        <a className="garden-gate-down" href="#garden-list"><LuChevronDown aria-hidden="true" /> 기다리는 분들 보기</a>
      </div>
    </div>
  );
}
