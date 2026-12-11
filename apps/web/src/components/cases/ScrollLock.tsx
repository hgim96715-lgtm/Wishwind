"use client";

import { useEffect } from "react";

/** 사건 파일이 위에 펼쳐져 있는 동안 뒤의 사건 벽이 함께 스크롤되지 않게 함 (아이폰은 body를 고정해야 서류철이 출렁이지 않음) */
export function ScrollLock() {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const y = window.scrollY;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.cssText;
    html.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${y}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    return () => {
      html.style.overflow = prevHtml;
      body.style.cssText = prevBody;
      window.scrollTo(0, y);
    };
  }, []);
  return null;
}
