import { getCases } from "@/lib/cases/api";
import { caseStamp, caseRoomCountry, CATEGORY_LABEL, caseLabels } from "@/lib/cases/labels";
import type { CaseCategory, CaseStatus, Country } from "@/lib/cases/types";
import type { CaseFilters } from "@/lib/cases/filters";
import { loadHomeData, type HomeData } from "@/components/home/v2/data";
import type { Locale } from "@/i18n/config";

export type Chip = { label: string; intent: Intent };
export type CaseCard = { slug: string; title: string; meta: string; summary: string; stamp: { label: string; color: string } };
export type Reply = { text: string; cards?: CaseCard[]; link?: { href: string; label: string }; chips?: Chip[]; offerInquiry?: boolean };
export type Intent = "hello" | "today" | "stats" | "recent" | "unsolved" | "missing" | "report" | "help" | "care" | "briefing" | "ask" | "search";

const kstToday = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
const shortTitle = (t: string) => t.replace(/\s*\([^)]*\)\s*$/, "").trim();
const n = (v: number, en: boolean) => v.toLocaleString(en ? "en-US" : "ko-KR");

function josa(word: string, a: string, b: string) {
  const code = word.trim().replace(/[\s)'"’”]+$/, "").slice(-1).charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return a;
  return (code - 0xac00) % 28 ? a : b;
}

export function chips(en: boolean, except?: Intent): Chip[] {
  const all: Chip[] = en
    ? [
        { label: "Today's memory", intent: "today" },
        { label: "How many cases?", intent: "stats" },
        { label: "Newest records", intent: "recent" },
        { label: "An unsolved case", intent: "unsolved" },
        { label: "I need help", intent: "help" },
        { label: "The garden", intent: "missing" },
        { label: "Someone is missing", intent: "report" },
        { label: "Send us a message", intent: "ask" },
      ]
    : [
        { label: "오늘의 기억", intent: "today" },
        { label: "기록은 몇 건이야?", intent: "stats" },
        { label: "최근 들어온 기록", intent: "recent" },
        { label: "미제 사건 하나", intent: "unsolved" },
        { label: "도움이 필요해요", intent: "help" },
        { label: "실종자들의 정원", intent: "missing" },
        { label: "가족이 실종됐어요", intent: "report" },
        { label: "문의하기", intent: "ask" },
      ];
  return all.filter((c) => c.intent !== except).slice(0, 5);
}

type ListItem = Awaited<ReturnType<typeof getCases>>["items"][number];

function card(c: ListItem, locale: Locale): CaseCard {
  const L = caseLabels(locale);
  const year = c.occurredAt ? new Date(c.occurredAt).getUTCFullYear() : null;
  const country = L.country[caseRoomCountry(c.country)].replace(/^\S+\s/, "");
  return {
    slug: c.slug,
    title: c.title,
    meta: [year, country, L.category[c.category]].filter(Boolean).join(" · "),
    summary: c.summary.length > 110 ? `${c.summary.slice(0, 108)}…` : c.summary,
    stamp: caseStamp(c, locale),
  };
}

const COUNTRY_WORDS: [RegExp, Country][] = [
  [/한국|국내|korea/i, "KR"], [/미국|america|\bus\b|usa/i, "US"], [/일본|japan/i, "JP"], [/영국|britain|\buk\b|england/i, "GB"],
];
const CATEGORY_WORDS: [RegExp, CaseCategory][] = [
  [/살인|murder|killing/i, "MURDER"], [/실종 ?사건|missing case/i, "MISSING"], [/납치|유괴|kidnap/i, "KIDNAPPING"],
  [/성범죄|성폭행|sexual/i, "SEXUAL_CRIME"], [/강도|robbery/i, "ROBBERY"], [/방화|arson/i, "ARSON"], [/테러|terror/i, "TERROR"], [/사기|fraud/i, "FRAUD"],
];
const FILLER = /(사건|기록|파일|에 ?대해|대해서?|관련(된)?|알려 ?줘|알려 ?주세요|찾아 ?줘|찾아 ?주세요|보여 ?줘|보여 ?주세요|궁금해|뭐야|있어\??|있나요\??|좀|please|tell me about|show me|find|cases?|about|\?)/gi;

/** 자유 질문을 정해진 대답 중 하나로 고름 (AI 없이 낱말로만) */
export function route(q: string): { intent: Intent; filters?: CaseFilters } {
  const s = q.trim();
  if (!s || /^(안녕|하이|hi\b|hello|hey)/i.test(s)) return { intent: "hello" };
  if (/폭행|맞았|맞고|맞아서|때려|때리|괴롭|왕따|따돌|성폭|성추행|스토킹|가정폭력|학대|자살|죽고 ?싶|우울|외로|너무 ?힘들|힘들어|무서워|두려워|abused|assault|beaten|suicid|overwhelmed|so scared/i.test(s)) return { intent: "care" };
  if (/182|신고|실종됐|사라졌|연락이 안|report|went missing/i.test(s)) return { intent: "report" };
  if (/도움|상담|긴급|위험해|학대|폭력|스토킹|자살|죽고 ?싶|힘들|연락(해야|할 ?곳)|전화 ?번호|help|hotline|crisis|emergency|abuse|violence/i.test(s)) return { intent: "help" };
  if (/문의|건의|제안|정정|틀렸|틀린|오류|잘못(된|됐)|삭제(해|해 ?주|요청)|내려 ?주|비공개|의견 ?보|연락(하|할) ?(방법|곳)|contact|feedback|correction|remove this|take (it|this) down/i.test(s)) return { intent: "ask" };
  if (/정원|실종자|garden|missing people/i.test(s)) return { intent: "missing" };
  if (/오늘의 기억|오늘.*(일어난|사건)|today/i.test(s)) return { intent: "today" };
  if (/몇 ?건|몇 ?개|통계|얼마나|how many|stats/i.test(s)) return { intent: "stats" };
  if (/최근|새로|요즘|newest|recent|latest/i.test(s)) return { intent: "recent" };
  if (/브리핑|소식|뉴스|briefing|news/i.test(s)) return { intent: "briefing" };
  const filters: CaseFilters = {};
  let rest = s;
  for (const [re, c] of COUNTRY_WORDS) if (re.test(rest)) { filters.country = c; rest = rest.replace(re, " "); break; }
  for (const [re, c] of CATEGORY_WORDS) if (re.test(rest)) { filters.category = c; rest = rest.replace(re, " "); break; }
  if (/미제|unsolved/i.test(rest)) { filters.status = "UNSOLVED" as CaseStatus; rest = rest.replace(/미제|unsolved/gi, " "); }
  else if (/해결|풀린|solved/i.test(rest)) { filters.status = "VERDICT"; rest = rest.replace(/해결된?|풀린|solved/gi, " "); }
  rest = rest.replace(FILLER, " ").replace(/[은는이가을를의에서도]\s/g, " ").replace(/\s+/g, " ").trim();
  if (rest.length >= 2) filters.q = rest.slice(0, 40);
  if (!filters.q && !filters.country && !filters.category && filters.status === "UNSOLVED") return { intent: "unsolved" };
  return { intent: "search", filters };
}

function todayReply(data: HomeData, en: boolean): Reply {
  const today = kstToday();
  const [yyyy, mmdd] = [Number(today.slice(0, 4)), today.slice(5)];
  const hit = data.dated.find((d) => d.mmdd === mmdd);
  if (hit) {
    const name = shortTitle(hit.title);
    const years = hit.year ? yyyy - hit.year : null;
    return {
      text: en
        ? `${years ? `${years} years ago today` : "On this day"}, ${name} happened. Let's remember it together today.`
        : `오늘은 ‘${name}’${josa(name, "이", "가")} 일어난 ${years ? `지 ${years}년이 되는 ` : ""}날이에요. 오늘 하루는 이 기록을 함께 기억해 줄래요?`,
      link: { href: `/cases?file=${encodeURIComponent(hit.slug)}`, label: en ? "Read the record" : "기록 읽기" },
    };
  }
  const pool = data.drawers.ALL;
  if (!pool.length) return { text: en ? "I couldn't open the drawers just now. Try again in a moment?" : "지금은 서랍을 열지 못했어요. 잠시 뒤에 다시 물어봐 줄래요?" };
  const c = pool[Math.floor(Date.parse(today) / 86_400_000) % pool.length];
  const name = shortTitle(c.title);
  return {
    text: en ? `No record matches today's date, so let's revisit ${name} instead.` : `오늘 날짜에 일어난 기록은 없어서, 대신 ‘${name}’${josa(name, "을", "를")} 다시 펼쳐 볼까요? 아직 답을 기다리는 기록이에요.`,
    link: { href: `/cases?file=${encodeURIComponent(c.slug)}`, label: en ? "Read the record" : "기록 읽기" },
  };
}

export async function answer(intent: Intent, locale: Locale, filters?: CaseFilters): Promise<Reply> {
  const en = locale === "en";
  const data = await loadHomeData(locale);
  switch (intent) {
    case "hello":
      return { text: en ? "Hi, I'm Baramong. I keep the records here. What would you like to find?" : "안녕하세요, 저는 바라몽이에요. 여기 있는 기록을 지키고 있어요. 어떤 이야기를 찾아볼까요?", chips: chips(en) };
    case "today":
      return { ...todayReply(data, en), chips: chips(en, "today") };
    case "stats": {
      const { cases, unsolved, missing, videos } = data.stats;
      if (cases === null) return { text: en ? "I couldn't count the records just now." : "지금은 기록을 세지 못했어요. 잠시 뒤에 다시 물어봐 줄래요?", chips: chips(en, "stats") };
      const L = caseLabels(locale);
      const byCountry = (["KR", "US", "JP", "GB", "OTHER"] as const)
        .filter((c) => data.drawerCounts[c])
        .map((c) => `${L.country[c].replace(/^\S+\s/, "")} ${n(data.drawerCounts[c], en)}`)
        .join(", ");
      return {
        text: en
          ? `There are ${n(cases, en)} records so far, and ${n(unsolved ?? 0, en)} of them are still unsolved (${byCountry}).${missing ? ` In the garden, ${n(missing, en)} people are still awaited.` : ""}${videos ? ` ${n(videos, en)} cases have a short film.` : ""}`
          : `지금까지 ${n(cases, en)}건의 기록이 모였고, 그중 ${n(unsolved ?? 0, en)}건은 아직 풀리지 않았어요. 나라별로는 ${byCountry}건이에요.${missing ? ` 정원에서는 ${n(missing, en)}명이 돌아오기를 기다리고 있어요.` : ""}${videos ? ` 짧은 영상으로 만든 기록도 ${n(videos, en)}편 있어요.` : ""}`,
        link: { href: "/cases", label: en ? "Open the archive" : "사건 기록실 가기" },
        chips: chips(en, "stats"),
      };
    }
    case "recent": {
      const items = (await getCases({}, locale)).items.slice(0, 3);
      return { text: en ? "These are the latest records to arrive." : "가장 최근에 들어온 기록들이에요.", cards: items.map((c) => card(c, locale)), chips: chips(en, "recent") };
    }
    case "unsolved": {
      const items = (await getCases({ status: "UNSOLVED" }, locale)).items;
      if (!items.length) return { text: en ? "I couldn't find an unsolved record right now." : "지금은 미제 기록을 찾지 못했어요.", chips: chips(en, "unsolved") };
      const c = items[Math.floor(Math.random() * items.length)];
      return { text: en ? "This one is still waiting for an answer." : "이 기록은 아직 답을 기다리고 있어요. 함께 기억해 줄래요?", cards: [card(c, locale)], chips: [{ label: en ? "Another one" : "다른 미제 사건", intent: "unsolved" }, ...chips(en, "unsolved").slice(0, 3)] };
    }
    case "missing": {
      const m = data.stats.missing;
      return {
        text: m
          ? en ? `${n(m, en)} people are in the garden, waiting to come home. Remembering a single name helps.` : `정원에는 지금 ${n(m, en)}명이 돌아오기를 기다리고 있어요. 한 사람의 얼굴과 이름을 기억해 주는 것만으로도 힘이 돼요.`
          : en ? "The garden keeps the faces of people still missing." : "정원에는 아직 돌아오지 못한 사람들의 얼굴이 놓여 있어요.",
        link: { href: "/missing", label: en ? "Visit the garden" : "정원으로" },
        chips: chips(en, "missing"),
      };
    }
    case "report":
      return {
        text: en
          ? "If someone may be missing in Korea, you don't have to wait 24 hours. Call 182 (or 112 in an emergency) right away. Recent photos, clothing, and the last place they were seen help a lot."
          : "실종 신고는 24시간을 기다릴 필요가 없어요. 지금 바로 182(급할 때는 112)에 알려 주세요. 최근 사진, 입고 있던 옷, 마지막으로 본 곳을 함께 말해 주면 찾는 데 큰 도움이 돼요.",
        link: { href: "/help", label: en ? "Numbers to call" : "신고·상담 번호" },
        chips: chips(en, "report"),
      };
    case "care":
      return {
        text: en
          ? "I'm so sorry you're going through this, and I'm glad you told me. It isn't your fault, and you don't have to carry it alone. If you're in danger right now, call 112 (or text 112; if you can't speak, call and press any number key). If it's all too heavy, 109 is open 24 hours. For violence, sexual violence or stalking, call 1366; for ages 9 to 24, 1388."
          : "많이 힘들었겠어요. 이렇게 이야기해 줘서 고마워요. 당신 잘못이 아니에요. 혼자 견디지 않아도 괜찮아요. 지금 위험하다면 112에 알려 주세요. 말하기 어려우면 문자 112를 보내거나, 전화를 연결한 뒤 아무 숫자 버튼을 눌러도 돼요. 마음이 너무 무거울 때는 109가 24시간 들어 줘요. 폭행·성폭력·스토킹은 1366, 9세부터 24세까지의 청소년은 1388에서도 이야기할 수 있어요.",
        link: { href: "/help", label: en ? "Numbers to call" : "신고·상담 번호" },
      };
    case "help":
      return {
        text: en
          ? "If you're in danger right now, call 112 (or text 112; if you can't speak, call and press any number key). When you're struggling emotionally, 109 is open 24 hours. For domestic or sexual violence and stalking, call 1366; for ages 9 to 24, 1388; for a missing person, 182."
          : "지금 위험하다면 112예요. 말하기 어려우면 문자 112를 보내거나, 전화를 연결한 뒤 아무 숫자 버튼을 눌러도 돼요. 마음이 힘들 때는 109(24시간), 가정폭력·성폭력·스토킹은 1366, 9세부터 24세까지의 청소년은 1388, 실종은 182에 연락할 수 있어요.",
        link: { href: "/help", label: en ? "Numbers to call" : "신고·상담 번호" },
        chips: chips(en, "help"),
      };
    case "ask":
      return {
        text: en
          ? "You can leave a message for us. A question, something that looks wrong in a record, a removal request, or just an idea for the site. We don't ask for your name or contact details."
          : "저에게 답이 없는 일은 사람에게 바로 남길 수 있어요. 궁금한 점, 기록에서 틀려 보이는 부분, 내려 달라는 요청, 사이트에 바라는 점 모두 괜찮아요. 이름이나 연락처는 묻지 않아요.",
        link: { href: "/contact", label: en ? "Write a message" : "문의·의견 남기기" },
        chips: chips(en, "ask"),
      };
    case "briefing": {
      const lines = data.briefing.slice(0, 3);
      return {
        text: lines.length ? (en ? `Today's news: ${lines.join(" / ")}` : `오늘 들어온 소식이에요. ${lines.map((l) => `‘${l}’`).join(", ")}`) : en ? "No news has arrived yet today." : "오늘은 아직 들어온 소식이 없어요.",
        link: { href: "/briefing", label: en ? "Open the briefing" : "브리핑 보기" },
        chips: chips(en, "briefing"),
      };
    }
    case "search": {
      const f = filters ?? {};
      const items = (await getCases(f, locale)).items;
      if (!items.length)
        return {
          text: en
            ? "I don't have a record about that yet. You can browse the archive, or pass your question straight to us."
            : "아직 그 이야기는 기록에 없어요. 사건 기록실을 둘러봐도 좋고, 이 질문을 그대로 사람에게 전해 줄 수도 있어요.",
          link: { href: "/cases", label: en ? "Open the archive" : "사건 기록실 가기" },
          offerInquiry: true,
          chips: chips(en),
        };
      const top = items.slice(0, 3);
      const what = [f.country ? caseLabels(locale).country[f.country].replace(/^\S+\s/, "") : null, f.status === "UNSOLVED" ? (en ? "unsolved" : "미제") : null, f.category ? (en ? caseLabels("en").category[f.category] : CATEGORY_LABEL[f.category]) : null, f.q ? `‘${f.q}’` : null].filter(Boolean).join(" ");
      const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();
      return {
        text: en
          ? `I found ${n(items.length, en)} record${items.length > 1 ? "s" : ""}${what ? ` for ${what}` : ""}.${items.length > 3 ? " Here are the first three." : ""}`
          : `${what ? `${what} ` : ""}기록을 ${n(items.length, en)}건 찾았어요.${items.length > 3 ? " 먼저 세 건을 보여 줄게요." : ""}`,
        cards: top.map((c) => card(c, locale)),
        link: items.length > 3 ? { href: `/cases?${qs}`, label: en ? "See all" : "모두 보기" } : undefined,
        chips: chips(en),
      };
    }
  }
}
