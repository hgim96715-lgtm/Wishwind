"use client";
import { useActionState, useState } from "react";
import type { AdminCardStory } from "@/lib/card-stories";
import type { ActionState } from "@/lib/admin/types";

type Slide = { image: string; alt: string };
async function convert(file: File): Promise<string> {
  if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) throw new Error("10MB 이하 이미지 파일을 선택해 주세요.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image(); image.src = url; await image.decode();
    const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("이미지를 처리할 수 없습니다."); ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.8, 0.65, 0.5, 0.35]) { const result = canvas.toDataURL("image/webp", quality); if (result.startsWith("data:image/webp;base64,") && result.length <= 220000) return result; }
    throw new Error("이미지가 너무 큽니다. 다른 이미지를 선택해 주세요.");
  } finally { URL.revokeObjectURL(url); }
}

export function CardStoryForm({ action, initial }: { action: (state: ActionState, form: FormData) => Promise<ActionState>; initial?: AdminCardStory }) {
  const [state, submit, pending] = useActionState(action, {});
  const [slides, setSlides] = useState<Slide[]>(initial?.slides ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const field = "mt-1 w-full rounded-lg border border-line bg-background px-3 py-2 text-foreground";
  return <form action={submit} className="max-w-3xl space-y-5 rounded-xl border border-line bg-surface p-5">
    <label className="block text-sm font-semibold">제목<input name="title" required maxLength={200} defaultValue={initial?.title} className={field} /></label>
    <label className="block text-sm font-semibold">짧은 소개<textarea name="summary" required maxLength={1000} defaultValue={initial?.summary} className={field} rows={2} /></label>
    <label className="block text-sm font-semibold">글로 함께 읽기<textarea name="body" required maxLength={15000} defaultValue={initial?.body} className={field} rows={10} /><span className="mt-1 block text-xs font-normal text-muted">이미지 내용을 글로 입력해 주세요.</span></label>
    <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-semibold">출처 이름<input name="sourceTitle" required maxLength={200} defaultValue={initial?.sourceTitle} className={field} /></label><label className="block text-sm font-semibold">출처 주소<input name="sourceUrl" type="url" required defaultValue={initial?.sourceUrl} className={field} /></label></div>
    <label className="block text-sm font-semibold">관련 사건 주소 (선택)<input name="relatedCaseSlug" maxLength={200} pattern="[a-z0-9_-]+" placeholder="예: sindang-station-stalking-murder" defaultValue={initial?.relatedCaseSlug ?? ""} className={field} /><span className="mt-1 block text-xs font-normal leading-5 text-muted">관련 사건이 있을 때 사건 주소의 마지막 부분을 입력합니다. 해당 사건이 바꾼 것 화면에서 이 카드뉴스를 함께 볼 수 있습니다.</span></label>
    <label className="block text-sm font-semibold">자료 확인일<input name="checkedOn" type="date" required defaultValue={initial?.checkedOn?.slice(0,10)} className={field} /></label>
    <div><p className="font-semibold">카드 이미지 · {slides.length}/6</p><p className="mt-1 text-xs text-muted">첫 번째 이미지가 표지입니다. 각 카드에 이미지 설명을 입력해 주세요.</p><input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={busy || slides.length >= 6} className="mt-3 block w-full text-sm" onChange={async e => { const files = Array.from(e.currentTarget.files ?? []); e.currentTarget.value = ""; if (slides.length + files.length > 6) { setError("최대 6장까지 추가할 수 있습니다."); return; } setBusy(true); setError(""); try { const added = await Promise.all(files.map(async f => ({ image: await convert(f), alt: "" }))); setSlides(old => [...old, ...added]); } catch (err) { setError(err instanceof Error ? err.message : "이미지를 처리하지 못했습니다."); } finally { setBusy(false); } }} />
      <ol className="mt-4 space-y-3">{slides.map((slide, i) => <li key={i} className="flex gap-3 rounded-lg border border-line p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={slide.image} alt="" className="h-24 w-20 shrink-0 rounded object-cover" /><div className="min-w-0 flex-1"><label className="block text-xs font-semibold">{i + 1}번째 이미지 설명<input required maxLength={300} value={slide.alt} onChange={e => setSlides(old => old.map((s, n) => n === i ? { ...s, alt: e.target.value } : s))} className={field} /></label><div className="mt-2 flex gap-3 text-xs text-jade-ink"><button type="button" disabled={i === 0} onClick={() => setSlides(old => { const copy = [...old]; [copy[i-1], copy[i]] = [copy[i], copy[i-1]]; return copy; })}>앞으로</button><button type="button" disabled={i === slides.length - 1} onClick={() => setSlides(old => { const copy = [...old]; [copy[i+1], copy[i]] = [copy[i], copy[i+1]]; return copy; })}>뒤로</button><button type="button" onClick={() => setSlides(old => old.filter((_, n) => n !== i))}>제거</button></div></div></li>)}</ol>
    </div>
    <input type="hidden" name="slides" value={JSON.stringify(slides)} />
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPublished" value="true" defaultChecked={initial?.isPublished} /> 공개하기 <span className="text-xs text-muted">체크하지 않으면 초안으로만 저장됨</span></label>
    {(error || state.error) && <p role="alert" className="text-sm text-red-500">{error || state.error}</p>}
    <button disabled={pending || busy || slides.length === 0} className="rounded-lg bg-jade-deep px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "이미지 준비 중…" : pending ? "저장 중…" : "저장하기"}</button>
  </form>;
}
