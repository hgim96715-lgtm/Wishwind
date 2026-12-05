"use client";

import { useMemo, useState } from "react";
import { LuArrowDown, LuArrowUp, LuEye, LuPencil, LuPlus, LuTrash2 } from "react-icons/lu";
import { StoryReading, toSections } from "@/components/card-stories/StoryReading";

type Pair = { question: string; answer: string };

/** 사이트에서 '질문 줄'로 알아보는 조건과 같게 (40자 이하, ?로 끝남) */
const MAX_Q = 40;

function fromBody(body: string | undefined): { intro: string; pairs: Pair[] } {
  if (!body?.trim()) return { intro: "", pairs: [{ question: "", answer: "" }] };
  const sections = toSections(body);
  const intro = sections.filter((s) => !s.question).flatMap((s) => s.paragraphs).join("\n\n");
  const pairs = sections.filter((s) => s.question).map((s) => ({ question: s.question!, answer: s.paragraphs.join("\n\n") }));
  return { intro, pairs: pairs.length ? pairs : [{ question: "", answer: "" }] };
}

/** 저장 형식은 예전과 같음: 질문 줄 + 답, 빈 줄로 구분 (사이트·기존 글 그대로 호환) */
function toBody(intro: string, pairs: Pair[]) {
  const blocks: string[] = [];
  if (intro.trim()) blocks.push(intro.trim());
  for (const p of pairs) {
    const q = p.question.trim();
    const a = p.answer.trim();
    if (!q && !a) continue;
    const question = q && !/[?？]$/.test(q) ? `${q}?` : q;
    blocks.push(question ? (a ? `${question}\n${a}` : question) : a);
  }
  return blocks.join("\n\n");
}

/**
 * 관리실 '글로 함께 읽기' 입력: 긴 글상자 하나 대신 묻고 답하는 메모지를 한 장씩 씀.
 * 사이트에 보이는 모양을 바로 미리 볼 수 있음
 */
export function StoryQaEditor({ initial }: { initial?: string }) {
  const start = useMemo(() => fromBody(initial), [initial]);
  const [intro, setIntro] = useState(start.intro);
  const [pairs, setPairs] = useState<Pair[]>(start.pairs);
  const [preview, setPreview] = useState(false);
  const body = toBody(intro, pairs);

  const set = (i: number, patch: Partial<Pair>) => setPairs((old) => old.map((p, n) => (n === i ? { ...p, ...patch } : p)));
  const move = (i: number, d: -1 | 1) => setPairs((old) => { const c = [...old]; [c[i], c[i + d]] = [c[i + d], c[i]]; return c; });
  const field = "w-full rounded-lg border border-[#d5c7a6] bg-[#fffaf2] px-3 py-2 text-[15px] text-[#3d3428] outline-none placeholder:text-[#a8987c] focus:border-[#b4643f]";

  return (
    <fieldset className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <legend className="text-sm font-semibold">글로 함께 읽기</legend>
          <p className="mt-0.5 text-xs text-muted">카드에 다 담지 못한 이야기를 질문과 답 한 쌍씩 적어 주세요. 사이트에서는 메모지 한 장씩 보입니다.</p>
        </div>
        <button type="button" onClick={() => setPreview((v) => !v)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-sm font-semibold hover:bg-background">
          {preview ? <><LuPencil aria-hidden className="size-4" />고쳐 쓰기</> : <><LuEye aria-hidden className="size-4" />사이트 모양 미리 보기</>}
        </button>
      </div>
      <input type="hidden" name="body" value={body} />

      {preview ? (
        <div className="rounded-2xl bg-background/60 p-4 sm:p-6">{body ? <StoryReading body={body} /> : <p className="text-sm text-muted">아직 적은 내용이 없어요.</p>}</div>
      ) : (
        <>
          <label className="block rounded-xl border border-dashed border-line p-3 text-xs font-semibold text-muted">
            들어가는 말 (선택)
            <textarea value={intro} onChange={(e) => setIntro(e.target.value)} rows={2} maxLength={2000} placeholder="질문 앞에 짧게 붙일 말이 있으면 적어 주세요." className={`mt-1.5 ${field}`} />
          </label>
          <ol className="space-y-4">
            {pairs.map((p, i) => (
              <li key={i} className="garden-theme-scope relative rounded-[5px] bg-[#f7f0e1] px-4 pb-4 pt-5 text-[#3d3428] shadow-[0_12px_24px_-18px_rgb(30_20_10/0.6)] [background-image:linear-gradient(rgb(120_100_70/0.07)_1px,transparent_1px),linear-gradient(90deg,rgb(120_100_70/0.07)_1px,transparent_1px)] [background-size:22px_22px]">
                <span aria-hidden className={`absolute -top-2 h-4 w-16 rounded-[2px] bg-[#dccaa5]/90 ${i % 2 ? "right-6 rotate-2" : "left-6 -rotate-3"}`} />
                <div className="flex items-center gap-2">
                  <span aria-hidden className="shrink-0 whitespace-nowrap font-display text-xl font-extrabold text-[#b4643f]">Q{i + 1}</span>
                  <input
                    value={p.question}
                    onChange={(e) => set(i, { question: e.target.value })}
                    maxLength={MAX_Q}
                    required={!!p.answer.trim()}
                    aria-label={`${i + 1}번째 질문`}
                    placeholder="예: 사전등록제란?"
                    className={`${field} font-display font-bold`}
                  />
                </div>
                <p className="mt-1 pl-9 text-[11px] text-[#8a7b63]">{p.question.length}/{MAX_Q}자 · 물음표로 끝나야 질문으로 보여요 (빠지면 저장할 때 붙임)</p>
                <textarea
                  value={p.answer}
                  onChange={(e) => set(i, { answer: e.target.value })}
                  rows={4}
                  maxLength={3000}
                  aria-label={`${i + 1}번째 답`}
                  placeholder="답을 적어 주세요. 문단은 빈 줄로 나눕니다. 자료 주소를 넣으면 '자료 보기' 단추로 보입니다."
                  className={`mt-2 ${field}`}
                />
                <div className="mt-2 flex justify-end gap-1 text-[#6b5a46]">
                  <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="위로" className="inline-flex size-8 items-center justify-center rounded-full hover:bg-black/5 disabled:opacity-30"><LuArrowUp aria-hidden className="size-4" /></button>
                  <button type="button" disabled={i === pairs.length - 1} onClick={() => move(i, 1)} aria-label="아래로" className="inline-flex size-8 items-center justify-center rounded-full hover:bg-black/5 disabled:opacity-30"><LuArrowDown aria-hidden className="size-4" /></button>
                  <button type="button" disabled={pairs.length === 1} onClick={() => setPairs((old) => old.filter((_, n) => n !== i))} aria-label="이 질문 지우기" className="inline-flex size-8 items-center justify-center rounded-full hover:bg-black/5 disabled:opacity-30"><LuTrash2 aria-hidden className="size-4" /></button>
                </div>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => setPairs((old) => [...old, { question: "", answer: "" }])} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-dashed border-line px-4 text-sm font-semibold text-jade-ink hover:bg-background">
            <LuPlus aria-hidden className="size-4" />질문 더하기
          </button>
        </>
      )}
    </fieldset>
  );
}
