export type FileType = "case" | "missing";
export type ShareChannel = "link" | "native" | "flyer" | "kakao";

export interface FileStats {
  views: number;
  today: number;
  shares: number;
}

const base = (type: FileType, key: string) => `/api/files/${type}/${encodeURIComponent(key)}`;

export async function fetchFileStats(type: FileType, key: string, signal?: AbortSignal): Promise<FileStats | null> {
  const res = await fetch(`${base(type, key)}`, { signal }).catch(() => null);
  return res?.ok ? ((await res.json()) as FileStats) : null;
}

/** 실패해도 화면에는 영향을 주지 않음 */
export function recordFileEvent(type: FileType, key: string, kind: "VIEW" | "SHARE", channel?: ShareChannel) {
  return fetch(base(type, key), {
    method: "POST",
    body: JSON.stringify({ kind, channel }),
    headers: { "content-type": "application/json" },
    keepalive: true,
  }).catch(() => null);
}

/** 사건은 사건 파일 주소, 실종자는 실종자들의 정원에서 카드가 바로 열리는 주소 */
/** 어느 주소로 들어와도 공유 링크는 공식 주소(wishwind.org)로 나가게 함 (로컬 개발만 예외) */
const shareOrigin = () => (/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) ? window.location.origin : "https://wishwind.org");

export function fileUrl(type: FileType, key: string, source = "share", origin = shareOrigin()) {
  const tag = `utm_source=${source}`;
  return type === "case" ? `${origin}/cases/${key}?${tag}` : `${origin}/missing?person=${encodeURIComponent(key)}&${tag}`;
}
