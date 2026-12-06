import type { Locale } from "@/i18n/config";

/** 사건 상세 화면(본문·판결·인물 탭) 고정 문구 */
const KO = {
  final: " (확정)",
  unknownPerson: "신원 미상",
  finalSentence: "확정 형량",
  latestRuling: "최근 판결",
  trialHistory: "재판 경과",
  noSentence: "등록된 판결 정보가 없습니다.",
  techTitle: "이 사건과 이어진 수사 기술",
  more: "더 보기",
  less: "접기",
  news: "최근 소식",
  noTimeline: "정리된 타임라인이 아직 없습니다.",
  photoAlt: (name: string) => `${name} 공개 사진`,
  perpetrator: "가해자",
  disclosed: "신상공개 결정: ",
  photoSource: "사진 출처: ",
  statusShort: { DECEASED: "사망", INJURED: "부상", MISSING: "실종", FOUND_ALIVE: "생존", UNKNOWN: "미상" } as Record<string, string>,
  countOf: (label: string, n: number) => `${label} ${n}명`,
  victims: "피해자",
  noVictims: "등록된 피해자 정보가 없습니다.",
  victimCount: "피해자 수: ",
  nameWithheld: "이름 비공개",
  ageAtTime: (age: number) => `당시 ${age}세`,
  suspects: "가해자 · 용의자",
  noSuspects: "아직 특정된 가해자나 용의자가 없습니다.",
  charges: "혐의 ",
  circumstances: "의심되는 정황",
  noCircumstances: "정리된 의심 정황이 아직 없습니다.",
};

const EN: typeof KO = {
  final: " (final)",
  unknownPerson: "Unidentified",
  finalSentence: "Final sentence",
  latestRuling: "Latest ruling",
  trialHistory: "Trial history",
  noSentence: "No court rulings recorded yet.",
  techTitle: "Investigative techniques linked to this case",
  more: "More",
  less: "Less",
  news: "Latest news",
  noTimeline: "No timeline has been put together yet.",
  photoAlt: (name: string) => `Released photo of ${name}`,
  perpetrator: "Perpetrator",
  disclosed: "Identity disclosed: ",
  photoSource: "Photo: ",
  statusShort: { DECEASED: "deceased", INJURED: "injured", MISSING: "missing", FOUND_ALIVE: "found alive", UNKNOWN: "unknown" },
  countOf: (label: string, n: number) => `${n} ${label}`,
  victims: "Victims",
  noVictims: "No victim information recorded yet.",
  victimCount: "Number of victims: ",
  nameWithheld: "Name withheld",
  ageAtTime: (age: number) => `age ${age} at the time`,
  suspects: "Perpetrators & suspects",
  noSuspects: "No perpetrator or suspect has been identified yet.",
  charges: "Charges: ",
  circumstances: "Suspicious circumstances",
  noCircumstances: "No suspicious circumstances recorded yet.",
};

export type DetailText = typeof KO;
export function detailText(locale: Locale): DetailText {
  return locale === "en" ? EN : KO;
}
