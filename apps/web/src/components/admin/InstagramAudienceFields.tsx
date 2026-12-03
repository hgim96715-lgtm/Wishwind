"use client";

import { useState } from "react";
import { inputClass } from "@/components/admin/ui";
import type { InstagramAudience, InstagramAudienceItem } from "@/lib/admin/types";

type Group = "countries" | "ageGroups" | "genders" | "followStatus";
const GROUPS: { key: Group; label: string; example: string }[] = [
  { key: "countries", label: "국가", example: "대한민국" },
  { key: "ageGroups", label: "연령대", example: "25–34세" },
  { key: "genders", label: "성별", example: "여성" },
  { key: "followStatus", label: "팔로우 여부", example: "팔로워가 아닌 사람" },
];

type Entry = InstagramAudienceItem & { key: string };
export function InstagramAudienceFields({ audience }: { audience?: InstagramAudience | null }) {
  const [groups, setGroups] = useState<Record<Group, Entry[]>>(() => Object.fromEntries(GROUPS.map(({ key }) => [key, (audience?.[key] ?? []).map((item, index) => ({ ...item, key: `${key}-${index}` }))])) as Record<Group, Entry[]>);
  const [sequence, setSequence] = useState(0);
  const add = (key: Group) => { setGroups((current) => ({ ...current, [key]: [...current[key], { key: `new-${sequence}`, label: "", percentage: 0 }] })); setSequence((value) => value + 1); };
  const remove = (group: Group, key: string) => setGroups((current) => ({ ...current, [group]: current[group].filter((item) => item.key !== key) }));
  return <details className="rounded-md border border-line px-3 py-2" open={!!audience}>
    <summary className="cursor-pointer text-sm font-medium">시청자 국가·연령·성별 (선택)</summary>
    <p className="mt-2 text-xs leading-5 text-muted">이 게시물의 인스타그램 인사이트에 표시된 비율을 직접 입력합니다. 제공되지 않은 항목은 비워 둡니다.</p>
    <div className="mt-3 grid gap-4 lg:grid-cols-2">{GROUPS.map(({ key, label, example }) => <fieldset key={key} className="min-w-0"><legend className="text-sm font-semibold">{label}</legend><div className="mt-2 space-y-2">{groups[key].map((item) => <div key={item.key} className="grid min-w-0 grid-cols-[minmax(0,1fr)_5.5rem_auto] items-center gap-2"><input className={`${inputClass} min-w-0`} name={`audience_${key}_label`} aria-label={`${label} 이름`} placeholder={example} defaultValue={item.label} required maxLength={80} /><input className={`${inputClass} min-w-0`} name={`audience_${key}_percentage`} aria-label={`${label} 비율 (%)`} type="number" min="0" max="100" step="any" defaultValue={item.key.startsWith("new-") ? "" : item.percentage} required placeholder="%" /><button type="button" className="shrink-0 whitespace-nowrap text-xs text-muted underline" aria-label={`${label} 항목 삭제`} onClick={() => remove(key, item.key)}>삭제</button></div>)}</div><button type="button" className="mt-2 text-xs font-semibold text-jade-ink underline" onClick={() => add(key)}>{label} 추가</button></fieldset>)}</div>
  </details>;
}
