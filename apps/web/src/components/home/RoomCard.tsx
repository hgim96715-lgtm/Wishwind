"use client";

import Link from "@/i18n/Link";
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
      className="group col-span-1 flex min-h-[156px] min-w-0 flex-col last:col-span-2 min-[360px]:last:col-span-1 items-start rounded-xl border bg-surface px-3 py-4 text-left outline-none transition-[border-color,box-shadow] duration-200 hover:shadow-[0_0_0_2px_(--accent)/15] focus-visible:ring-2 focus-visible:ring-(--accent)/40 sm:min-h-[190px] sm:px-5 sm:py-5 md:min-h-[160px] md:flex-row md:items-center md:gap-3 lg:gap-4"
      style={{ "--accent": room.accent, borderColor: `${room.accent}99` } as React.CSSProperties}
    >
      <div
        className="mb-auto h-[68px] w-[68px] shrink-0 sm:h-24 sm:w-24 md:mb-0 md:h-20 md:w-20 lg:h-24 lg:w-24"
      >
        <RoomEmblem slug={room.slug} />
      </div>
      <span className="mt-5 flex min-w-0 max-w-full flex-col md:mt-0">
        <span className="text-[0.8125rem] font-bold leading-tight tracking-tight text-foreground [overflow-wrap:anywhere] sm:text-base md:text-lg">{room.title}</span>
        <span className="mt-1 min-[360px]:min-h-[2.75em] md:min-h-0 text-[0.625rem] leading-snug text-muted [overflow-wrap:anywhere] sm:text-xs md:text-sm">{room.shortDesc}</span>
      </span>
    </MotionLink>
  );
}
