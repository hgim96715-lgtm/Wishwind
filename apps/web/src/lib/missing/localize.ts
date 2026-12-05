import type { Locale } from "@/i18n/config";
import type { MissingSource } from "./types";

/**
 * API가 내려주는 한국어 라벨(제보처·출처·FBI 인상착의 항목명)을 영어 화면에 맞게 바꿈.
 * 국내 자료 본문(안전Dream 원문)은 손대지 않음.
 */
const TIP_EN: Record<MissingSource, string> = {
  FBI: "Submit a tip to the FBI",
  SAFE182: "Korean National Police tip page",
};
const SOURCE_EN: Record<MissingSource, string> = {
  FBI: "Federal Bureau of Investigation (FBI)",
  SAFE182: "Korean National Police Agency",
};
const APPEARANCE_EN: [RegExp, string][] = [
  [/^인종:/m, "Race:"],
  [/^머리색:/m, "Hair:"],
  [/^눈동자:/m, "Eyes:"],
  [/^키:/m, "Height:"],
  [/^몸무게:/m, "Weight:"],
  [/^특징:/m, "Scars and marks:"],
];

export function tipLabel(source: MissingSource, label: string, locale: Locale) {
  return locale === "en" ? TIP_EN[source] ?? label : label;
}

export function sourceLabel(source: MissingSource, label: string, locale: Locale) {
  return locale === "en" ? SOURCE_EN[source] ?? label : label;
}

export function appearanceText(source: MissingSource, text: string | null, locale: Locale) {
  if (!text || locale !== "en" || source !== "FBI") return text;
  return APPEARANCE_EN.reduce((s, [re, en]) => s.replace(new RegExp(re.source, "gm"), en), text);
}
