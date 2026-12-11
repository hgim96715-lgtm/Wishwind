"use client";

import { useLayoutEffect } from "react";
import { FONT_KEY, THEME_KEY } from "@/lib/theme";

/** 언어를 바꾸면 <html>이 새로 만들어져 data-theme이 사라지므로, 첫 화면을 그리기 전에 저장한 테마를 다시 붙임 */
export function ThemeGuard() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    try {
      if (!root.dataset.theme) {
        const t = localStorage.getItem(THEME_KEY);
        const dark = t === "dark" || (t !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
        root.dataset.theme = dark ? "dark" : "light";
      }
      if (!root.dataset.font) {
        const f = localStorage.getItem(FONT_KEY);
        if (f === "1" || f === "2") {
          root.dataset.font = f;
          root.style.fontSize = f === "1" ? "112.5%" : "125%";
        }
      }
      if (!root.dataset.from && sessionStorage.getItem("ww-from") === "ig") root.dataset.from = "ig";
    } catch { /* 저장소를 못 읽으면 기기 설정을 따름 */ }
  }, []);
  return null;
}
