/** 릴스 캡션에 적힌 위시윈드 사건 주소에서 슬러그 후보를 뽑음. /cases/<슬러그> 와 ?file=<슬러그> 둘 다 본다 */
export function caseSlugsInCaption(caption: string | undefined | null): string[] {
  if (!caption) return [];
  const found: string[] = [];
  for (const re of [/\/(?:en\/)?cases\/([a-z0-9][a-z0-9-]{0,199})/gi, /[?&]file=([a-zA-Z0-9_-]{1,200})/g]) {
    for (const match of caption.matchAll(re)) {
      const slug = match[1].toLowerCase();
      if (!found.includes(slug)) found.push(slug);
    }
  }
  return found.slice(0, 5);
}
