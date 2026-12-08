"use client";

import Image from "next/image";
import Link from "@/i18n/Link";
import { useEffect, useRef } from "react";
import { LuArrowUpRight } from "react-icons/lu";

const ROOMS = {
  ko: {
    title: "날개 하나가 방 하나입니다",
    intro: "네 날개가 함께 돌아야 바람개비가 돕니다. 들어가고 싶은 방을 골라 주세요.",
    items: [
      { slug: "cases", href: "/cases", title: "사건방", text: "끝난 사건과 미제 사건의 흐름을 기록으로 따라가는 곳" },
      { slug: "missing", href: "/missing", title: "실종자들의 정원", text: "지금도 누군가 돌아오기를 기다리는 사람들의 이야기" },
      { slug: "changes", href: "/changes#case-changes", title: "사건이 바꾼 것들", text: "사건 이후 달라진 법과 제도, 남은 사람들이 바꾼 것" },
      { slug: "briefing", href: "/briefing", title: "브리핑룸", text: "새 사건 소식과 통계, 오늘 함께 기억할 한 사람" },
    ],
  },
  en: {
    title: "Each blade is a room",
    intro: "The pinwheel only turns when all four blades move together. Pick a room to enter.",
    items: [
      { slug: "cases", href: "/cases", title: "Case Files", text: "Follow solved and unsolved cases through the record" },
      { slug: "missing", href: "/missing", title: "Garden of the Missing", text: "People someone is still waiting to see come home" },
      { slug: "changes", href: "/changes#case-changes", title: "What Changed", text: "Laws and systems that changed after each case" },
      { slug: "briefing", href: "/briefing", title: "Briefing Room", text: "New case reports, statistics, and one person to remember today" },
    ],
  },
} as const;

const COLORS = { cases: ["#c9785a", "#9d5a40"], missing: ["#76a487", "#55836a"], changes: ["#d3a654", "#ad853a"], briefing: ["#7f99b2", "#5f7a95"] } as const;
const TURN = { cases: 0, missing: 90, changes: 180, briefing: 270 } as const;

function Blade({ slug }: { slug: keyof typeof COLORS }) {
  const [fill, fold] = COLORS[slug];
  return (
    <svg viewBox="0 0 220 220" aria-hidden className="room-blade">
      <g className="room-blade__turn">
        <g transform={`translate(110 110) rotate(${TURN[slug]})`}>
          {[0, 90, 180, 270].map((r) => (
            <g key={r} transform={`rotate(${r})`} opacity={r === 0 ? 1 : 0.14}>
              <path d="M0 0 L0 -104 Q66 -98 74 -30 Z" fill={r === 0 ? fill : "currentColor"} />
              {r === 0 && <path d="M0 0 L74 -30 L30 -24 Z" fill={fold} />}
            </g>
          ))}
          <circle r="8" fill="currentColor" opacity=".5" />
        </g>
      </g>
    </svg>
  );
}

export function RoomBlades({ lang = "ko" }: { lang?: "ko" | "en" }) {
  const t = ROOMS[lang];
  const list = useRef<HTMLUListElement>(null);
  // 손가락 화면에는 hover가 없으니, 카드가 화면에 들어올 때 날개를 한 바퀴 돌림
  useEffect(() => {
    const el = list.current;
    if (!el || !window.matchMedia("(hover: none)").matches) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -30% 0px" });
    el.querySelectorAll(".room-card").forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, []);
  return (
    <nav aria-labelledby="room-blades-title" className="room-blades">
      <div className="room-blades__head">
        <h2 id="room-blades-title">{t.title}</h2>
        <p>{t.intro}</p>
      </div>
      <ul ref={list}>
        {t.items.map((room) => (
          <li key={room.slug}>
            <Link href={room.href} className="room-card" style={{ "--room": COLORS[room.slug][0] } as React.CSSProperties}>
              <Blade slug={room.slug} />
              <span className="room-card__body">
                <span className="room-card__title">{room.title}<LuArrowUpRight aria-hidden /></span>
                <span className="room-card__text">{room.text}</span>
              </span>
              <Image src={`/images/rooms/${room.slug}-character.webp`} alt="" width={256} height={256} unoptimized className="room-card__mascot" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
