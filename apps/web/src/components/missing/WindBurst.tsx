"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

export type Burst = { id: number; x: number; y: number; text: string };

const BLADES = [["#f6d3c2", "#d98f78"], ["#fbefcd", "#e3c27f"], ["#dcebd6", "#94b897"], ["#dde7f1", "#93abc8"]];

export function burstAt(_el: Element | null, text: string): Burst {
  return { id: Date.now(), x: 0, y: 0, text };
}

/** 바람을 보낼 때: 화면 정중앙에서 큰 수채 바람개비가 커지며 힘차게 돌다가 사라짐 (회전은 GPU로, 그림자는 돌지 않는 층에) */
export function WindBurst({ burst, onDone }: { burst: Burst | null; onDone: () => void }) {
  useEffect(() => {
    if (!burst) return;
    const t = setTimeout(onDone, 2600);
    return () => clearTimeout(t);
  }, [burst, onDone]);
  if (!burst || typeof document === "undefined") return null;
  const font = getComputedStyle(document.querySelector(".hv2") ?? document.body).getPropertyValue("--serif-ko") || undefined;
  return createPortal(
    <div key={burst.id} className="mc-burst" aria-hidden="true">
      <span className="mc-burst__stage">
      <span className="mc-burst__shadow" />
      <span className="mc-burst__spin">
      <svg viewBox="-120 -120 240 240" className="mc-burst__pin">
        {BLADES.map(([hi, lo], i) => (
          <g key={i} transform={`rotate(${i * 90})`}>
            <path d="M0 0 L-16 -102 L96 -98 Z" fill={hi} />
            <path d="M0 0 L96 -98 C 92 -56 66 -14 10 8 Z" fill={lo} />
          </g>
        ))}
        <circle r="9" fill="#f3e6cc" />
      </svg>
      </span>
      </span>
      <p className="mc-burst__t" style={{ fontFamily: font }}>{burst.text}</p>
    </div>,
    document.body,
  );
}
