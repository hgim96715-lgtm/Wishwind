"use client";

import Image from "next/image";
import Link from "@/i18n/Link";
import { ROOMS, ROOMS_EN } from "@/lib/rooms";

/** 방 색 날개 하나짜리 작은 바람개비 */
function Blade({ color }: { color: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0">
      {[0, 90, 180, 270].map((r, i) => (
        <path key={r} d="M10 10 L10 1 Q17 1.8 17.4 7.6 Z" transform={`rotate(${r} 10 10)`} fill={color} opacity={i === 0 ? 1 : 0.28} />
      ))}
    </svg>
  );
}

/** 언덕 아래 세 방. 상자 대신 바라몽이 서 있는 자리로 나눔 */
export function RoomDoors({ lang = "ko" }: { lang?: "ko" | "en" }) {
  const rooms = lang === "en" ? ROOMS_EN : ROOMS;
  return (
    <nav aria-label={lang === "en" ? "Rooms" : "방 목록"} className="-mt-2 mb-16 md:mb-24">
      <ul className="grid divide-y divide-line md:grid-cols-3 md:gap-10 md:divide-y-0">
        {rooms.map((room) => (
          <li key={room.slug}>
            <Link
              href={room.href}
              className="group flex items-center gap-5 rounded-2xl py-5 outline-none focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:ring-offset-background md:flex-col md:items-start md:gap-6 md:py-0"
              style={{ "--tw-ring-color": room.accent } as React.CSSProperties}
            >
              <span className="relative grid size-[5.5rem] shrink-0 place-items-end md:size-40">
                <span aria-hidden className="absolute inset-x-1 bottom-0 h-1/3 rounded-[50%] opacity-25 transition-transform duration-300 group-hover:scale-x-110" style={{ backgroundColor: room.accent }} />
                <Image
                  src={`/images/rooms/${room.slug}-character.webp`}
                  alt=""
                  width={256}
                  height={256}
                  unoptimized
                  className="relative h-full w-full object-contain object-bottom transition-transform duration-300 ease-out group-hover:-translate-y-2 motion-reduce:transition-none"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <Blade color={room.accent} />
                  <span className="font-display text-xl font-extrabold md:text-2xl">{room.title}</span>
                </span>
                <span className="mt-2 block max-w-[22rem] text-sm leading-6 text-muted break-keep">{room.description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
