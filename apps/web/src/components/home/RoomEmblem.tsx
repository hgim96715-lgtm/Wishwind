import Image from "next/image";
import type { RoomSlug } from "@/lib/rooms";

/** 카드의 이름이 이미 방을 설명하므로 캐릭터 이미지는 장식으로 표시함. */
export function RoomEmblem({ slug }: { slug: RoomSlug }) {
  return (
    <Image
      src={`/images/rooms/${slug}-character.webp`}
      alt=""
      width={256}
      height={256}
      loading="eager"
      unoptimized
      className="h-full w-full object-contain"
    />
  );
}
