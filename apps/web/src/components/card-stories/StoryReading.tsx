import Image from "next/image";
import { LuArrowUpRight } from "react-icons/lu";

export interface Section {
  question: string | null;
  paragraphs: string[];
}

/** 본문을 '질문 줄'(짧고 ?로 끝나는 줄) 기준으로 나눠 묻고 답하는 노트로 만듦 */
export function toSections(body: string): Section[] {
  const sections: Section[] = [];
  let current: Section = { question: null, paragraphs: [] };
  for (const block of body.split(/\n\s*\n/)) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    const [first, ...rest] = lines;
    if (first.length <= 40 && /[?？]$/.test(first)) {
      if (current.question || current.paragraphs.length) sections.push(current);
      current = { question: first, paragraphs: rest.length ? [rest.join("\n")] : [] };
    } else {
      current.paragraphs.push(lines.join("\n"));
    }
  }
  if (current.question || current.paragraphs.length) sections.push(current);
  return sections;
}

const URL_RE = /(https?:\/\/[^\s)]+)/g;

/** 글 속 주소는 길게 늘어놓지 않고 '자료 보기' 작은 버튼으로 */
function Paragraph({ text, en }: { text: string; en: boolean }) {
  const parts = text.split(URL_RE);
  return (
    <p className="story-memo__p whitespace-pre-line text-[0.9375rem] leading-[1.85] text-[#4a4033] break-keep">
      {parts.map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="story-memo__src mx-0.5 inline-flex items-center gap-0.5 rounded-full bg-[#e9dfc9] px-2 py-0.5 align-middle text-xs font-semibold text-[#5a4a33] hover:bg-[#dccfb2]">
            {en ? "Source" : "자료 보기"} <LuArrowUpRight aria-hidden className="size-3" />
          </a>
        ) : (
          <span key={i}>{part.replace(/:\s*$/, ":")}</span>
        ),
      )}
    </p>
  );
}

/**
 * 카드뉴스 '글로 함께 읽기': 질문마다 따로 떼어 낸 메모지를 테이프로 붙여 둔 모양.
 * 한 장짜리 긴 종이 대신 묻고 답하는 한 쌍씩 끊어 읽기 쉽게. 밤에도 종이색은 그대로(따뜻한 크림)
 */
export function StoryReading({ body, en = false }: { body: string; en?: boolean }) {
  const sections = toSections(body);
  let q = 0;
  return (
    <section aria-labelledby="story-reading-title" className="mt-14">
      <div className="flex items-center gap-4">
        <Image src="/images/rooms/briefing-character.webp" alt="" width={128} height={128} unoptimized className="size-16 shrink-0 object-contain drop-shadow-[0_8px_12px_rgb(30_20_10/0.35)]" />
        <div className="min-w-0">
          <h2 id="story-reading-title" className="font-display text-2xl font-extrabold">{en ? "Read it as text" : "글로 함께 읽기"}</h2>
          <p className="mt-1 text-sm leading-6 text-muted break-keep">{en ? "What the cards couldn't fit, written up by Baramong as questions and answers." : "카드에 다 담지 못한 이야기를 바라몽이 묻고 답하듯 정리했어요."}</p>
        </div>
      </div>

      <ol className="mt-8 space-y-7 px-1.5">
        {sections.map((sec, i) => {
          const n = sec.question ? ++q : 0;
          const tilt = i % 2 === 0 ? "-rotate-[0.2deg]" : "rotate-[0.25deg]";
          const tape = i % 2 === 0 ? "left-8 -rotate-3" : "right-8 rotate-2";
          return (
            <li key={i} className={`story-memo relative rounded-[5px] bg-[#f7f0e1] px-5 pb-6 pt-7 text-[#3d3428] shadow-[0_18px_34px_-22px_rgb(30_20_10/0.65)] [background-image:linear-gradient(rgb(120_100_70/0.07)_1px,transparent_1px),linear-gradient(90deg,rgb(120_100_70/0.07)_1px,transparent_1px)] [background-size:22px_22px] motion-reduce:rotate-0 sm:px-8 ${tilt}`}>
              <span aria-hidden className={`story-memo__tape absolute -top-2.5 h-5 w-20 rounded-[2px] bg-[#dccaa5]/90 ${tape}`} />
              {sec.question && (
                <h3 className="flex items-baseline gap-3 font-display text-[1.3rem] font-extrabold leading-snug break-keep">
                  <span aria-hidden className="story-memo__q shrink-0 text-[1.6rem] leading-none text-[#b4643f]">Q{n}</span>
                  <span className="min-w-0">{sec.question}</span>
                </h3>
              )}
              <div className={`space-y-3 ${sec.question ? "story-memo__rule mt-4 border-t border-dashed border-[#d5c7a6] pt-4" : ""}`}>
                {sec.paragraphs.map((p, j) => <Paragraph key={j} text={p} en={en} />)}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
