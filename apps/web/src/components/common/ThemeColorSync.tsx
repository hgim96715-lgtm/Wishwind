"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * 휴대폰 상태 표시줄·주소창 색을 지금 화면 맨 위 색(풍경 하늘, 없으면 바탕색)에 맞춤.
 * 사이트 안에서 밤/낮을 바꿔도 따라 바뀜
 */
export function ThemeColorSync() {
  const pathname = usePathname();
  useEffect(() => {
    const apply = () => {
      // 실종자들의 정원은 시간대·날씨에 따라 스스로 맞춤 (GardenField)
      if (document.querySelector(".gf-probe")) return;
      const scene = document.querySelector<HTMLElement>(".home-scene");
      const css = getComputedStyle(scene ?? document.documentElement);
      const color = (scene ? css.getPropertyValue("--sky-top") : css.getPropertyValue("--background")).trim();
      if (!color) return;
      let metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
      if (metas.length === 0) {
        const m = document.createElement("meta");
        m.name = "theme-color";
        document.head.appendChild(m);
        metas = [m];
      }
      // 기기 설정별로 나뉜 값을 하나로 맞춤 (사이트 안에서 고른 밤/낮이 우선)
      metas.forEach((m) => { m.removeAttribute("media"); m.content = color; });
    };
    // 사파리는 <html>의 data-theme만 바뀌면 안쪽 색 변수를 예전 값으로 두는 경우가 있음(밝은 바탕에 밤 카드).
    // 틀 요소에도 같은 값을 붙여 그 아래 색을 다시 계산하게 함
    const syncFrames = () => {
      const theme = document.documentElement.dataset.theme ?? "";
      document.querySelectorAll<HTMLElement>(".hv2, .hv2-tokens").forEach((el) => { el.dataset.themeSync = theme; });
    };
    const onChange = () => { syncFrames(); apply(); };
    syncFrames();
    apply();
    const t = window.setTimeout(onChange, 300);
    const mo = new MutationObserver(onChange);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-garden-phase"] });
    return () => { mo.disconnect(); window.clearTimeout(t); };
  }, [pathname]);
  return null;
}
