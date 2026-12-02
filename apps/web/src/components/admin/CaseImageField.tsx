"use client";

import { useId, useState } from "react";
import { makeThumbnail } from "./ReelThumbnailField";
import { inputClass } from "./ui";

type CaseImage = { data: string | null; alt: string | null; sourceUrl: string | null; credit: string | null };

export function CaseImageField({ image }: { image: CaseImage }) {
  const id = useId();
  const [value, setValue] = useState("");
  const [state, setState] = useState("idle");
  const [message, setMessage] = useState("");
  const preview = value === "remove" ? null : value || image.data;
  return (
    <div className="space-y-3 rounded-lg border border-line p-4">
      <label htmlFor={id} className="block text-sm font-semibold">사건 이미지</label>
      <p className="text-xs text-muted">JPG·PNG·WebP, 원본 10MB 이하. 사건 개요에 표시됩니다.</p>
      <input id={id} type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm" onChange={async (event) => {
        const file = event.currentTarget.files?.[0]; if (!file) return;
        setState("processing"); setMessage("이미지를 준비하고 있습니다.");
        try { setValue(await makeThumbnail(file)); setState("idle"); setMessage("저장하면 이미지가 반영됩니다."); }
        catch (error) { setState("error"); setMessage(error instanceof Error ? error.message : "이미지를 처리할 수 없습니다."); }
      }} />
      <input type="hidden" name="caseImageData" value={value} />
      <input type="hidden" name="caseImageState" value={state} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview && <div><img src={preview} alt="등록할 사건 이미지 미리보기" className="max-h-48 max-w-full rounded object-contain" /></div>}
      {preview && <button type="button" className="text-sm text-clay-ink underline" onClick={() => { setValue("remove"); setState("idle"); setMessage("저장하면 이미지가 삭제됩니다."); }}>이미지 삭제</button>}
      {preview && <div className="space-y-3">
        <label className="block text-sm">대체 설명<input className={inputClass} name="caseImageAlt" required maxLength={300} defaultValue={image.alt ?? ""} /></label>
        <label className="block text-sm">이미지 출처 주소<input className={inputClass} name="caseImageSourceUrl" type="url" required maxLength={1000} defaultValue={image.sourceUrl ?? ""} placeholder="https://" /></label>
        <label className="block text-sm">저작자·이용 조건<input className={inputClass} name="caseImageCredit" required maxLength={300} defaultValue={image.credit ?? ""} /></label>
      </div>}
      {message && <p role="status" className="text-xs text-muted">{message}</p>}
    </div>
  );
}
