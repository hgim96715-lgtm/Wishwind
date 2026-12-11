"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useLocale } from "@/i18n/client";

/** 실제 카드 너비에서 한 줄보다 긴 설명만 접어 보여 줌. */
export function RelatedDescription({ text }: { text: string }) {
  const en = useLocale() === "en";
  const measureRef = useRef<HTMLParagraphElement>(null);
  const [overflowing, setOverflowing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const descriptionId = useId();

  useEffect(() => {
    const measure = measureRef.current;
    if (!measure) return;
    const check = () => setOverflowing(measure.scrollHeight > measure.clientHeight + 1);
    const observer = new ResizeObserver(check);
    observer.observe(measure);
    check();
    document.fonts.ready.then(check).catch(() => {});
    return () => observer.disconnect();
  }, [text]);

  return (
    <div className="relative mt-2">
      <p ref={measureRef} aria-hidden="true" className="pointer-events-none invisible absolute inset-x-0 top-0 line-clamp-1 whitespace-pre-wrap break-words text-sm leading-6 [overflow-wrap:anywhere]">{text}</p>
      <p id={descriptionId} className={`whitespace-pre-wrap break-words text-sm leading-6 text-muted [overflow-wrap:anywhere] ${overflowing && !expanded ? "line-clamp-1" : ""}`}>{text}</p>
      {overflowing && <button type="button" aria-expanded={expanded} aria-controls={descriptionId} onClick={() => setExpanded((value) => !value)} className="relative z-10 mt-1 min-h-8 py-1 text-xs font-medium text-brand-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">{expanded ? (en ? "Show less" : "설명 접기") : (en ? "Show more" : "설명 더 보기")}</button>}
    </div>
  );
}
