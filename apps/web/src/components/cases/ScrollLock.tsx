"use client";

import { useEffect } from "react";

/** 사건 파일이 위에 펼쳐져 있는 동안 뒤의 사건 벽이 함께 스크롤되지 않게 함 */
export function ScrollLock() {
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => { html.style.overflow = prev; };
  }, []);
  return null;
}
