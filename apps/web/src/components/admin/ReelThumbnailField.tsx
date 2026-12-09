"use client";

import { useId, useState } from "react";

/** WebP를 지원하지 않는 브라우저에서는 작은 JPEG를 서버에서 변환한다. */
export async function makeThumbnail(file: File): Promise<string> {
  if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) throw new Error("10MB 이하의 이미지 파일을 선택해 주세요.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error("이미지를 읽을 수 없습니다.");
    const scale = Math.min(1, 480 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("이미지를 처리할 수 없습니다.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.78, 0.65, 0.5, 0.4, 0.3]) {
      const result = canvas.toDataURL("image/webp", quality);
      if (!result.startsWith("data:image/webp;base64,")) {
        for (const fallbackQuality of [0.78, 0.65, 0.5, 0.4, 0.3]) {
          const fallback = canvas.toDataURL("image/jpeg", fallbackQuality);
          if (fallback.startsWith("data:image/jpeg;base64,") && fallback.length <= 340_000) return fallback;
        }
        throw new Error("이미지를 처리할 수 없습니다. 다른 이미지를 선택해 주세요.");
      }
      if (result.length <= 340_000) return result;
    }
    throw new Error("이미지가 너무 큽니다. 다른 이미지를 선택해 주세요.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ReelThumbnailField({ hasThumbnail }: { hasThumbnail: boolean }) {
  const id = useId();
  const [value, setValue] = useState("");
  const [state, setState] = useState<"idle" | "processing" | "error">("idle");
  const [message, setMessage] = useState("");

  return (
    <div className="space-y-2 rounded-md border border-line p-3">
      <label htmlFor={id} className="block text-sm font-medium">최근 다룬 사건 이미지 (선택)</label>
      <p className="text-xs text-muted">릴스에 연결한 사건의 홈 카드에 표시됨. 이미지가 없으면 기본 그림을 사용함.</p>
      <input id={id} type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm" onChange={async (event) => {
        const file = event.currentTarget.files?.[0];
        if (!file) return;
        setState("processing"); setValue(""); setMessage("이미지 준비 중…");
        try {
          const data = await makeThumbnail(file);
          setValue(data); setState("idle"); setMessage("이미지가 준비됨. 저장을 눌러 적용함.");
        } catch (error) {
          setState("error"); setMessage(error instanceof Error ? error.message : "이미지를 처리할 수 없습니다.");
        }
      }} />
      <input type="hidden" name="thumbnailData" value={value} />
      <input type="hidden" name="thumbnailState" value={state} />
      {value.startsWith("data:image/") ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="선택한 이미지 미리보기" className="h-28 w-36 rounded object-cover" />
      ) : hasThumbnail && value !== "remove" ? <p className="text-xs text-muted">현재 이미지가 등록되어 있음.</p> : null}
      {(hasThumbnail || value.startsWith("data:image/")) && value !== "remove" && (
        <button type="button" className="text-xs text-clay-ink underline" onClick={() => { setValue("remove"); setState("idle"); setMessage("저장하면 이미지가 제거됨."); }}>이미지 제거</button>
      )}
      {message && <p role="status" className="text-xs text-muted">{message}</p>}
    </div>
  );
}
