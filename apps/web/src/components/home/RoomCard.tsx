"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { Room } from "@/lib/rooms";
import { RoomEmblem } from "./RoomEmblem";

const MotionLink = motion.create(Link);

export function RoomCard({ room }: { room: Room }) {
  return (
    <MotionLink
      href={room.href}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 320, damping: 22 }}
      className="group flex min-h-[138px] flex-col items-start rounded-xl border bg-surface px-3 py-4 text-left outline-none transition-[border-color,box-shadow] duration-200 hover:shadow-[0_0_0_2px_(--accent)/15] focus-visible:ring-2 focus-visible:ring-(--accent)/40 sm:min-h-[170px] sm:px-5 sm:py-5"
      style={{ "--accent": room.accent, borderColor: `${room.accent}99` } as React.CSSProperties}
    >
      <div
        className="mb-auto flex h-10 w-10 items-center justify-start"
      >
        <RoomEmblem slug={room.slug} />
      </div>
      <span className="mt-3 text-[13px] font-bold leading-tight tracking-tight text-foreground sm:text-base">
        {room.title}
      </span>
      <span className="mt-1 text-[10px] leading-snug text-muted sm:text-xs">
        {room.shortDesc}
      </span>
    </MotionLink>
  );
}
