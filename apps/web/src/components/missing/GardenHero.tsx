"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { LuChevronDown } from "react-icons/lu";
import type { MissingSummary } from "@/lib/missing/types";
import type { Weather } from "@/lib/weather/types";
import { currentHour } from "./time-of-day";
import { phaseAt, type GardenPhase } from "./garden/expo-environment";

const Scene = dynamic(() => import("./garden/ExhibitionScene"), { ssr: false });

/**
 * 카드 화면 맨 위의 정원 입구: 3D 정원을 보기만 하는 장면으로 깔고(걷기·누르기 없음),
 * 화면 밖으로 내려가면 3D 그리기를 멈춰 카드 목록을 볼 때 폰이 뜨거워지지 않게 함.
 */
export function GardenHero({ grouped, covered = false, weather = null }: { grouped: MissingSummary[][]; covered?: boolean; weather?: Weather | null }) {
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
          <div className="garden-winter-mailbox">
            <svg viewBox="0 0 90 150" aria-hidden="true">
              <ellipse cx="45" cy="144" rx="34" ry="5" fill="#48536b" opacity=".18" />
              <path d="M35 100h20v41H35z" fill="#9d7960" stroke="#755846" strokeWidth="3" />
              <path d="M11 48c0-24 15-36 34-36s34 12 34 36v55H11z" fill="#b86b62" stroke="#755447" strokeWidth="4" strokeLinejoin="round" />
              <path d="M13 45c1-23 14-33 32-33s31 10 32 33c-9 3-15 0-19-3-6 5-11 5-17 0-7 6-15 7-28 3z" fill="#f8f4ea" stroke="#dbcfc0" strokeWidth="2" />
              <rect x="22" y="59" width="46" height="7" rx="3" fill="#704c42" /><rect x="29" y="76" width="32" height="17" rx="2" fill="#efd9b5" />
              <path d="m29 77 16 10 16-10" fill="none" stroke="#a78872" strokeWidth="2" />
            </svg>
          </div>
          <div className="garden-winter-campfire">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <ellipse cx="50" cy="91" rx="35" ry="5" fill="#48536b" opacity=".18" />
              <path d="M19 85 75 69l6 9-55 16zM22 70l58 15-5 9-58-15z" fill="#987456" stroke="#765943" strokeWidth="3" strokeLinejoin="round" />
              <g className="garden-winter-flame"><path d="M50 78C29 73 31 58 41 47c0 9 7 8 6-4-1-11 8-17 12-25 1 15 13 22 13 39 0 12-9 20-22 21z" fill="#e6a165" /><path d="M51 77c-10-3-9-11-3-18 1 5 4 3 6-4 5 5 9 10 8 15-1 5-5 7-11 7z" fill="#f5d698" /></g>
            </svg>
          </div>
          <span className="garden-winter-piece garden-winter-sleigh"><Image width={800} height={800} src="/images/winter-garden/sleigh.webp" alt="" /></span>
          <span className="garden-winter-piece garden-winter-deer"><Image width={800} height={800} src="/images/winter-garden/deer.webp" alt="" /></span>
          <span className="garden-winter-piece garden-winter-sign"><Image width={800} height={800} src="/images/winter-garden/sign.webp" alt="" /></span>
          <span className="garden-winter-piece garden-winter-snowman"><Image width={800} height={800} src="/images/winter-garden/snowman.webp" alt="" /></span>
          <span className="garden-winter-piece garden-winter-baramong"><Image width={800} height={800} src="/images/winter-garden/baramong.webp" alt="" /></span>
        </div>}
        <h1 className="sr-only">실종자들의 정원</h1>
      </section>
      <div className="garden-gate-actions">
        <a className="garden-gate-down" href="#garden-list"><LuChevronDown aria-hidden="true" /> 기다리는 분들 보기</a>
      </div>
    </div>
  );
}
