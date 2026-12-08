import type { SyntheticEvent } from "react";

/**
 * 실종자 사진은 FBI·경찰청 서버에서 바로 받음. 첫 요청이 가끔 끊기거나 늦게 실패해서
 * 바로 '사진 없음'으로 바꾸면 새로고침해야 사진이 보였음 → 한 번은 잠시 뒤 다시 받아 보고, 그래도 안 되면 포기함
 */
export function retryPhoto(fail: () => void, delay = 1200) {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.dataset.retried) return fail();
    img.dataset.retried = "1";
    const src = img.src;
    window.setTimeout(() => {
      if (!img.isConnected) return;
      img.src = `${src}${src.includes("?") ? "&" : "?"}retry=1`;
    }, delay);
  };
}
