import { LuArrowLeft, LuArrowRight, LuExternalLink } from "react-icons/lu";

export function LinkArrow({ direction = "right" }: { direction?: "left" | "right" | "external" }) {
  const Icon = direction === "left" ? LuArrowLeft : direction === "external" ? LuExternalLink : LuArrowRight;
  return <Icon aria-hidden="true" className="inline-block size-[1em] shrink-0 align-[-0.12em]" />;
}
