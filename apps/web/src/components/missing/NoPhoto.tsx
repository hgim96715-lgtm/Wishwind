"use client";

import "./no-photo.css";
import { useT } from "@/i18n/client";

/**
 * 사진이 공개되지 않았거나 불러오지 못한 분: 빈칸이나 깨진 그림 대신
 * 줄 노트 위에 이름 첫 글자와 작은 바람개비를 그려 둔 종이.
 */
export function NoPhoto({ name, failed = false, small = false }: { name: string; failed?: boolean; small?: boolean }) {
  const { t } = useT();
  const first = Array.from(name.trim())[0] ?? "";
  return (
    <span className={small ? "nophoto nophoto-small" : "nophoto"} role="img" aria-label={`${name}: ${failed ? t.garden.photoFailed : t.garden.noPhoto}`}>
      <svg className="nophoto-pin" viewBox="0 0 40 46" aria-hidden="true">
        <path d="m20 19 1 26" stroke="#a08b6a" strokeWidth="2.5" />
        {["#d98a6c", "#e6bd62", "#7fae94", "#8fa8c4"].map((fill, i) => <path key={fill} d="M20 19 5 14 11 3Z" transform={`rotate(${i * 90} 20 19)`} fill={fill} />)}
        <circle cx="20" cy="19" r="2.2" fill="#fff4d2" />
      </svg>
      <span className="nophoto-initial font-display" aria-hidden="true">{first}</span>
      <span className="nophoto-text" aria-hidden="true">{failed ? t.garden.photoFailed : t.garden.noPhoto}</span>
    </span>
  );
}
