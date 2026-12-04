"use client";

import Image from "next/image";
import Link from "next/link";
import { ROOMS, ROOMS_EN } from "@/lib/rooms";

/** 세 방으로 들어가는 문. 방마다 바람개비 날개 색 하나를 깃발처럼 씀 */
export function RoomDoors({ lang = "ko" }: { lang?: "ko" | "en" }) {
  const rooms = lang === "en" ? ROOMS_EN : ROOMS;
  return (
    <nav aria-label={lang === "en" ? "Rooms" : "방 목록"} className="mb-12 grid gap-3 md:grid-cols-3 md:gap-4">
      {rooms.map((room) => (
        <Link
          key={room.slug}
          href={room.href}
          className="group relative flex min-h-[7.5rem] items-center gap-4 overflow-hidden rounded-2xl bg-surface py-4 pl-5 pr-3 outline-none ring-(--accent) transition-shadow focus-visible:ring-2 md:min-h-[15rem] md:flex-col md:items-start md:justify-between md:p-6"
          style={{ "--accent": room.accent } as React.CSSProperties}
        >
          <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 md:inset-x-0 md:bottom-auto md:h-1.5 md:w-auto" style={{ backgroundColor: room.accent }} />
          <span className="min-w-0 flex-1 md:flex-none">
            <span className="block text-xl font-bold tracking-tight md:text-2xl">{room.title}</span>
            <span className="mt-1.5 block text-sm leading-6 text-muted break-keep">{room.description}</span>
          </span>
          <Image
            src={`/images/rooms/${room.slug}-character.webp`}
            alt=""
            width={256}
            height={256}
            unoptimized
            className="h-20 w-20 shrink-0 object-contain transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:rotate-[-4deg] motion-reduce:transition-none md:-mb-2 md:h-28 md:w-28 md:self-end"
          />
        </Link>
      ))}
    </nav>
  );
}
