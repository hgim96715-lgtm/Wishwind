import { HomeLogo } from "@/components/common/HomeLogo";
import { RoomEmblem } from "@/components/home/RoomEmblem";
import { getRoom, type RoomSlug } from "@/lib/rooms";

interface RoomHeaderProps {
  slug: RoomSlug;
}

export function RoomHeader({ slug }: RoomHeaderProps) {
  const room = getRoom(slug);

  return (
    <header className="border-b border-line pb-8">
      <div className={["cases", "briefing"].includes(slug) ? "hidden md:block" : ""}><HomeLogo large /></div>

      <div className={`flex items-center gap-4 ${["cases", "briefing"].includes(slug) ? "mt-2 md:mt-10" : "mt-10"}`}>
        <span className="block size-16 shrink-0 sm:size-20"><RoomEmblem slug={slug} /></span>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-subtle">
            {room.subtitle}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">{room.title}</h1>
        </div>
      </div>
      <p className="mt-4 text-muted">{room.description}</p>
    </header>
  );
}
