"use client";

import { ROOMS, ROOMS_EN } from "@/lib/rooms";
import { RoomCard } from "./RoomCard";

export function RoomGrid({ lang = "ko" }: { lang?: "ko" | "en" }) {
  const rooms = lang === "en" ? ROOMS_EN : ROOMS;

  return (
    <nav aria-label={lang === "en" ? "Rooms" : "방 목록"} className="mb-8 grid w-full grid-cols-2 gap-2.5 min-[360px]:grid-cols-3 sm:gap-3">
      {rooms.map((room) => <RoomCard key={room.slug} room={room} />)}
    </nav>
  );
}
