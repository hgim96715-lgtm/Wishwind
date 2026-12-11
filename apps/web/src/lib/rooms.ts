import type { IconType } from "react-icons";
import { LuFolderSearch, LuClipboardList, LuUserRoundSearch } from "react-icons/lu";

export type RoomSlug = "cases" | "missing" | "briefing";

export interface Room {
  slug: RoomSlug;
  href: `/${RoomSlug}`;
  title: string;
  subtitle: string;
  description: string;
  /** 컴팩트 카드용 한 줄 부제 */
  shortDesc: string;
  icon: IconType;
  accent: string;
  /** 방 카드에 표시할 성격 배지 */
  badge: string;
}

export const ROOMS: readonly Room[] = [
  {
    slug: "cases",
    href: "/cases",
    title: "사건 기록실",
    subtitle: "Case Files",
    description: "끝난 사건과 미제 사건을 함께 살펴보는 곳",
    shortDesc: "사건의 흐름과 기록 보기",
    icon: LuFolderSearch,
    accent: "#c46a4b",
    badge: "미제부터 종결까지",
  },
  {
    slug: "missing",
    href: "/missing",
    title: "실종자들의 정원",
    subtitle: "Missing Persons",
    description: "지금도 누군가 기다리고 있는 사람들의 이야기",
    shortDesc: "기다리는 사람 함께 기억하기",
    icon: LuUserRoundSearch,
    accent: "#3f8f84",
    badge: "3D 바람개비 정원",
  },
  {
    slug: "briefing",
    href: "/briefing",
    title: "바람 브리핑",
    subtitle: "Wind Briefing",
    description: "새로운 사건 소식과 통계를 살펴보고, 실종된 한 사람을 함께 기억하는 곳",
    shortDesc: "새 소식과 오늘 기억할 사람",
    icon: LuClipboardList,
    accent: "#4f78a8",
    badge: "새 소식 · 통계",
  },
] as const;

export const ROOMS_EN: readonly Room[] = [
  {
    slug: "cases",
    href: "/cases",
    title: "Case Files",
    subtitle: "Case Files",
    description: "Closed cases and cold cases, side by side",
    shortDesc: "Explore case histories",
    icon: LuFolderSearch,
    accent: "#c46a4b",
    badge: "Cold cases to closed",
  },
  {
    slug: "missing",
    href: "/missing",
    title: "Garden of the Missing",
    subtitle: "Missing Persons",
    description: "Stories of people someone is still waiting for",
    shortDesc: "Remember those still missing",
    icon: LuUserRoundSearch,
    accent: "#3f8f84",
    badge: "3D Windmill Garden",
  },
  {
    slug: "briefing",
    href: "/briefing",
    title: "Wind Briefing",
    subtitle: "Wind Briefing",
    description: "Today's news, new cases, and crime statistics in one place",
    shortDesc: "News and people to remember",
    icon: LuClipboardList,
    accent: "#4f78a8",
    badge: "News · Stats",
  },
] as const;

export function getRoom(slug: RoomSlug): Room {
  const room = ROOMS.find((r) => r.slug === slug);
  if (!room) throw new Error(`Unknown room: ${slug}`);
  return room;
}
