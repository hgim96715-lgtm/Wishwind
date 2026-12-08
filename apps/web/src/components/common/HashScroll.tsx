"use client";

import { useEffect } from "react";

/** 주소에 #이 있으면 그 자리로 내려감. 위쪽 내용이 늦게 불러와져 자리가 밀려도 잠시 동안 다시 맞춤 (사용자가 스크롤하면 멈춤) */
export function HashScroll() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    let active = true;
    const go = () => { if (active) document.getElementById(id)?.scrollIntoView({ block: "start" }); };
    const stop = () => { active = false; ro.disconnect(); };
    const ro = new ResizeObserver(go);
    ro.observe(document.body);
    go();
    const timer = window.setTimeout(stop, 2500);
    window.addEventListener("wheel", stop, { once: true, passive: true });
    window.addEventListener("touchstart", stop, { once: true, passive: true });
    return () => { stop(); window.clearTimeout(timer); window.removeEventListener("wheel", stop); window.removeEventListener("touchstart", stop); };
  }, []);
  return null;
}
