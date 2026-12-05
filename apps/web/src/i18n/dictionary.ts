import type { Locale } from "./config";
import { en } from "./dict/en";
import { ko } from "./dict/ko";

export type Dictionary = typeof ko;
const dictionaries: Record<Locale, Dictionary> = { ko, en };

export const dictionaryFor = (locale: Locale) => dictionaries[locale];
