import { LuArrowUpRight } from "react-icons/lu";

interface Section {
  question: string | null;
  paragraphs: string[];
}

/** 본문을 '질문 줄'(짧고 ?로 끝나는 줄) 기준으로 나눠 묻고 답하는 노트로 만듦 */
function toSections(body: string): Section[] {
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
function Paragraph({ text }: { text: string }) {
  const parts = text.split(URL_RE);
  return (
    <p className="whitespace-pre-line text-[15px] leading-8 text-[#4a4033]">
      {parts.map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="mx-0.5 inline-flex items-center gap-0.5 rounded-full bg-[#e9dfc9] px-2 py-0.5 align-middle text-xs font-semibold text-[#5a4a33] hover:bg-[#dccfb2]">
            자료 보기 <LuArrowUpRight aria-hidden className="size-3" />
          </a>
        ) : (
          <span key={i}>{part.replace(/:\s*$/, ":")}</span>
        ),
      )}
    </p>
  );
}

/**
 * 카드뉴스 '글로 함께 읽기': 모눈 종이 노트에 질문은 명조로 크게, 답은 그 아래에.
 * 카드뉴스와 같은 종이·테이프 결 (밤에는 record-card 규칙으로 살짝 어둡게)
 */
export function StoryReading({ body }: { body: string }) {
  const sections = toSections(body);
  return (
    <section aria-labelledby="story-reading-title" className="record-card relative mt-12 rounded-[6px] bg-[#f6efe0] px-6 pb-8 pt-10 text-[#3d3428] shadow-[0_22px_44px_-26px_rgb(30_20_10/0.6)] [background-image:linear-gradient(rgb(120_100_70/0.07)_1px,transparent_1px),linear-gradient(90deg,rgb(120_100_70/0.07)_1px,transparent_1px)] [background-size:24px_24px] sm:px-10">
      <span aria-hidden className="absolute -top-3 left-8 h-6 w-24 -rotate-2 rounded-[2px] bg-[#dccaa5]/85" />
      <span aria-hidden className="absolute -top-3 right-10 h-6 w-16 rotate-3 rounded-[2px] bg-[#dccaa5]/70" />
      <h2 id="story-reading-title" className="font-display text-2xl font-extrabold">글로 함께 읽기</h2>
      <p className="mt-1 text-sm text-[#8a7b63]">카드에 다 담지 못한 이야기를 묻고 답하듯 정리했어요.</p>

      <div className="mt-8 space-y-8">
        {sections.map((sec, i) => (
          <div key={i} className={i > 0 ? "border-t border-dashed border-[#cdbf9f] pt-8" : ""}>
            {sec.question && (
              <h3 className="flex items-start gap-3 font-display text-xl font-extrabold leading-snug break-keep">
                <span aria-hidden className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-[#b4643f] font-sans text-xs font-bold text-[#fbf5e8]">Q</span>
                {sec.question}
              </h3>
            )}
            <div className={`space-y-3 ${sec.question ? "mt-3 sm:pl-10" : ""}`}>
              {sec.paragraphs.map((p, j) => <Paragraph key={j} text={p} />)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
