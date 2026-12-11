"use client";

import { useState, type ReactNode } from "react";
import { LuArrowRight, LuTrendingDown, LuTrendingUp } from "react-icons/lu";
import { StatsChart } from "@/components/stats/StatsChart";
import {
  CHECKED_ON,
  CRIME_NOTES,
  CRIME_RATE,
  CRIME_SOURCE,
  POLICE_SOURCE,
  RECIDIVISM,
  RECIDIVISM_SOURCE,
  policeSeries,
} from "@/lib/stats/crime";
import type { PoliceCounts } from "@/lib/stats/api";
import { useLocale } from "@/i18n/client";

/** 영어 화면 라벨 (숫자·출처 원본은 lib/stats/crime.ts 그대로) */
const LABEL_EN: Record<string, string> = {
  all: "All criminal-code offenses", murder: "Murder", robbery: "Robbery", sexual: "Sexual violence", assault: "Assault",
  theft: "Theft", violence: "Violence", release: "Ex-prisoners back in prison", juvenile: "Youths back in juvenile detention",
  probation: "Reoffending on probation", hospital: "Readmission to the national forensic hospital",
};
const HELP_EN: Record<string, string> = {
  release: "Share of people released four years earlier who returned to prison within three years",
  juvenile: "Share of youths released from juvenile detention who returned within three years",
  probation: "Share of people on probation that year who were sanctioned again for a new offense",
  hospital: "Share of people released from court-ordered treatment who were readmitted within three years",
};
const NOTES_EN: Record<string, string> = {
  sexual: "Sexual violence has been counted with rape since 2002 and renamed in 2014. More reporting may also play a part, so a rise doesn't necessarily mean that much more crime.",
};
const SOURCE_EN = {
  rate: "Supreme Prosecutors' Office, Crime Analysis; Statistics Korea population projections · e-Nara Index",
  count: "Korean National Police Agency, five major crimes (Public Data Portal)",
  recidivism: "Ministry of Justice probation and administrative statistics; Institute of Justice, White Paper on Crime · e-Nara Index",
};

type Tab = "trend" | "recidivism" | "ours";

/** 숫자를 가져온 공식 자료 페이지 */
const SOURCE_URL = {
  rate: "https://www.index.go.kr/unify/idx-info.do?idxCd=4262",
  count: "https://www.data.go.kr/data/15083810/fileData.do",
  recidivism: "https://www.index.go.kr/unity/potal/indicator/IndexInfo.do?cdNo=2&clasCd=10&idxCd=F0235",
} as const;

const seg = (on: boolean) =>
  `whitespace-nowrap rounded-full px-4 py-2 text-sm transition-colors ${on ? "bg-foreground font-semibold text-background" : "text-muted hover:text-foreground"}`;

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm transition-colors ${on ? "border-foreground bg-foreground font-semibold text-background" : "border-line bg-transparent hover:border-foreground/40"}`;

/** 글자 화살표(→) 대신 쓰는 아이콘. 글자 높이에 맞춰 줄 안에 들어감 */
function Arrow({ en = false }: { en?: boolean }) {
  return <LuArrowRight role="img" aria-label={en ? "to" : "에서"} className="mx-1 inline size-[0.9em] align-[-0.12em]" />;
}


/** 처음 해와 마지막 해를 견준 변화 (원본 숫자로 계산만 함) */
function change(points: readonly (readonly [number, number])[]) {
  const first = points[0];
  const last = points[points.length - 1];
  const pct = ((last[1] - first[1]) / first[1]) * 100;
  return { first, last, pct };
}

const pctText = (pct: number) => `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${Math.abs(pct).toFixed(0)}%`;

/** 바람 브리핑 '숫자로 보기': 공식 통계로 범죄가 늘었는지 줄었는지, 재범은 얼마나 되는지 */
export function CrimeStats({ ourCases, police, bare = false }: { ourCases?: ReactNode; /** 제목·설명 없이 (바깥에서 제목을 붙일 때) */ bare?: boolean; /** 경찰청 발생 건수. API에서 못 받으면 null이고 그 기준 전환 버튼은 숨김 */ police?: PoliceCounts | null }) {
  const en = useLocale() === "en";
  const fmt = (v: number) => v.toLocaleString(en ? "en-US" : "ko-KR", { maximumFractionDigits: 1 });
  const lab = (c: { id: string; label: string }) => (en ? LABEL_EN[c.id] ?? c.label : c.label);
  const policeData = police ? policeSeries(police.rows) : [];
  const [tab, setTab] = useState<Tab>("trend");
  const [basis, setBasis] = useState<"rate" | "count">("rate");
  const [crimeId, setCrimeId] = useState<string>("all");
  const [recId, setRecId] = useState<string>("release");

  const dataset = basis === "rate" || policeData.length === 0 ? CRIME_RATE : policeData;
  const crime = dataset.find((c) => c.id === crimeId) ?? dataset[0];
  const crimeChange = change(crime.points);
  const rec = RECIDIVISM.find((r) => r.id === recId) ?? RECIDIVISM[0];
  const recFirst = rec.points[0];
  const recLast = rec.points[rec.points.length - 1];

  return (
    <section aria-labelledby={bare ? undefined : "numbers-title"} aria-label={bare ? (en ? "By the numbers" : "숫자로 보기") : undefined}>
      {!bare && <>
      <h2 id="numbers-title" className="font-display text-2xl font-extrabold tracking-[-0.01em] md:text-3xl">{en ? "By the numbers" : "숫자로 보기"}</h2>
      <p className="mt-1.5 text-sm text-muted">{en ? "Official South Korean statistics: is crime rising or falling, and how many people reoffend?" : "공식 통계로 범죄가 늘었는지 줄었는지, 다시 죄를 짓는 사람이 얼마나 되는지 봅니다."}</p>
      </>}

      <div role="tablist" aria-label={en ? "Statistic" : "통계 종류"} className="mt-5 inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-surface p-1">
        <button type="button" role="tab" aria-selected={tab === "trend"} onClick={() => setTab("trend")} className={seg(tab === "trend")}>
          {en ? "Crime trends" : "범죄 추이"}
        </button>
        <button type="button" role="tab" aria-selected={tab === "recidivism"} onClick={() => setTab("recidivism")} className={seg(tab === "recidivism")}>
          {en ? "Reoffending" : "재범"}
        </button>
        {ourCases && (
          <button type="button" role="tab" aria-selected={tab === "ours"} onClick={() => setTab("ours")} className={seg(tab === "ours")}>
            {en ? "Our case files" : "우리 사건 기록"}
          </button>
        )}
      </div>

      <div className="mt-4 rounded-2xl bg-surface p-5 sm:p-7">
        {tab === "trend" ? (
          <>
            {policeData.length > 0 && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 border-b border-line pb-4">
              {(
                [
                  ["rate", en ? "Per 100,000 people (2013–2024)" : "인구 10만 명당 (2013~2024)"],
                  ["count", `${en ? "Police counts" : "경찰청 발생 건수"} (${policeData[0].points[0][0]}~${policeData[0].points[policeData[0].points.length - 1][0]})`],
                ] as const
              ).map(([id, text]) => (
                <button key={id} type="button" aria-pressed={basis === id} onClick={() => { setBasis(id); setCrimeId(id === "rate" ? "all" : "murder"); }} className={`border-b-2 pb-1 text-xs transition-colors ${basis === id ? "border-foreground font-semibold text-foreground" : "border-transparent text-muted hover:text-foreground"}`}>
                  {text}
                </button>
              ))}
            </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {dataset.map((c) => (
                <button key={c.id} type="button" aria-pressed={c.id === crimeId} onClick={() => setCrimeId(c.id)} className={chip(c.id === crimeId)}>
                  {lab(c)}
                </button>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:items-center lg:gap-10">
            <div>
              <p className="text-sm font-semibold">{lab(crime)}</p>
              <p className={`mt-1 text-[clamp(3rem,10vw,4.5rem)] font-extrabold leading-none tracking-[-0.04em] tabular-nums ${crimeChange.pct <= 0 ? "text-jade-ink" : "text-clay-ink"}`}>{pctText(crimeChange.pct)}</p>
              <p className="mt-3 text-sm leading-6 text-muted">
                {en ? <>{crimeChange.first[0]}: {fmt(crimeChange.first[1])}<Arrow en={en} />{crimeChange.last[0]}: {fmt(crimeChange.last[1])}</> : <>{crimeChange.first[0]}년 {fmt(crimeChange.first[1])}건<Arrow en={en} />{crimeChange.last[0]}년 {fmt(crimeChange.last[1])}건</>}
              </p>
              <p className="mt-1 text-xs text-subtle">{basis === "rate" ? (en ? "Offenses per 100,000 people (prosecutors' data)" : "인구 10만 명당 발생건수 (검찰 집계)") : (en ? "Reported offenses (police data, not adjusted for population)" : "발생 건수 (경찰 집계, 인구로 나누지 않음)")}</p>
            </div>
            <div>
              <StatsChart
                series={[{ id: crime.id, label: lab(crime), color: "var(--color-brand-fg)", points: crime.points }]}
                en={en}
                                label={en ? `${lab(crime)} ${basis === "rate" ? "per 100,000 people" : "offenses"} over time` : `${crime.label} ${basis === "rate" ? "인구 10만 명당 발생건수" : "발생 건수"} 추이`}
              />
            </div>
            </div>
            {basis === "rate" && CRIME_NOTES[crime.id] && <p className="mt-2 text-sm leading-6 text-muted">{en ? NOTES_EN[crime.id] : CRIME_NOTES[crime.id]}</p>}

            <div className="mt-8 overflow-x-auto">
              <table className="w-full min-w-[22rem] text-sm">
                <caption className="pb-2 text-left text-xs text-subtle">
                  {en ? <>{dataset[0].points[0][0]}<Arrow en={en} />{dataset[0].points[dataset[0].points.length - 1][0]} at a glance</> : <>{dataset[0].points[0][0]}년<Arrow en={en} />{dataset[0].points[dataset[0].points.length - 1][0]}년, 한눈에</>}
                </caption>
                <tbody>
                  {(dataset === CRIME_RATE ? CRIME_RATE.slice(1) : policeData).map((c) => {
                    const ch = change(c.points);
                    return (
                      <tr key={c.id} className="border-t border-line">
                        <th scope="row" className="py-2 pr-3 text-left font-medium">{lab(c)}</th>
                        <td className="py-2 pr-3 tabular-nums text-muted">
                          {fmt(ch.first[1])}<Arrow en={en} />{fmt(ch.last[1])}
                        </td>
                        <td className={`py-2 text-right font-semibold tabular-nums ${ch.pct <= 0 ? "text-jade-ink" : "text-clay-ink"}`}>
                          <span className="inline-flex items-center justify-end gap-1">
                            {ch.pct <= 0 ? <LuTrendingDown aria-hidden className="size-4" /> : <LuTrendingUp aria-hidden className="size-4" />}
                            {pctText(ch.pct)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-xs leading-5 text-subtle">
              {en ? (
                <>
                  {basis === "count" && "These are offenses counted by the police. Categories and counting rules differ from the prosecutors' data, so the numbers don't match, and population change isn't reflected. "}
                  {basis === "rate" && "Criminal-code offenses converted to a rate per 100,000 people. "}Changes in law or in how willing people are to report also move these numbers, so a rise or fall doesn't directly measure how safe society is.
                </>
              ) : (
                <>
                  {basis === "count" && "경찰이 집계한 발생 건수입니다. 검찰 통계와 집계 기준·분류(예: 성폭력과 강간·강제추행, 폭행과 폭력)가 달라 숫자가 서로 다르고, 인구 변화는 반영되지 않았습니다. "}
                  {basis === "rate" && "형법범죄 발생건수를 인구 10만 명당으로 환산한 값입니다. "}법이 바뀌거나 신고하는 분위기가 달라지면 숫자도 달라질 수 있어, 숫자의 늘고 줄음이 곧 사회의 안전 정도를 뜻하지는 않습니다.
                </>
              )}
            </p>
          </>
        ) : tab === "recidivism" ? (
          <>
            <div className="flex flex-wrap gap-2">
              {RECIDIVISM.map((s) => (
                <button key={s.id} type="button" aria-pressed={s.id === recId} onClick={() => setRecId(s.id)} className={chip(s.id === recId)}>
                  {lab(s)}
                </button>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:items-center lg:gap-10">
            <div>
            <p className="text-sm font-semibold">{lab(rec)}</p>
            <p className="mt-1 text-[clamp(3rem,10vw,4.5rem)] font-extrabold leading-none tracking-[-0.04em] tabular-nums text-clay-ink">{fmt(recLast[1])}%</p>
            <p className="mt-3 text-sm leading-6 text-muted">
              {rec.id === "release"
                ? en ? `${fmt(recLast[1])}% of released prisoners returned to prison within three years (${recLast[0]}).` : `출소자 ${fmt(recLast[1])}%가 3년 안에 다시 교도소에 들어갔습니다 (${recLast[0]}년).`
                : (
                    <>
                      {en ? <>{lab(rec)}: {recFirst[0]} {fmt(recFirst[1])}%<Arrow en={en} />{recLast[0]} {fmt(recLast[1])}%</> : <>{rec.label}: {recFirst[0]}년 {fmt(recFirst[1])}%<Arrow en={en} />{recLast[0]}년 {fmt(recLast[1])}%</>}
                    </>
                  )}
            </p>
            <p className="mt-1 text-xs leading-5 text-subtle">
              {rec.id === "release" ? (en ? `The other ${fmt(100 - recLast[1])}% did not return within three years. ` : `나머지 ${fmt(100 - recLast[1])}%는 3년 안에 돌아오지 않았습니다. `) : ""}
              {en ? HELP_EN[rec.id] : rec.help}.
            </p>
            </div>
            <div>
              <StatsChart series={[{ id: rec.id, label: lab(rec), color: "var(--color-brand-fg)", points: rec.points }]} suffix="%" en={en} label={en ? `${lab(rec)} over time` : `${rec.label} 추이`} />
            </div>
            </div>
            <p className="mt-4 text-xs leading-5 text-subtle">
              {en
                ? "Only people who returned to prison or a similar institution are counted, so this isn't everyone who reoffended. People in the news with long records stand out, but they don't represent this average."
                : "다시 교도소 등에 들어간 경우만 세므로 실제로 다시 죄를 지은 사람 전체와 같지 않습니다. 뉴스에 나오는 전과가 아주 많은 사람의 사례는 눈에 띄는 경우이고, 이 평균을 대표하지 않습니다."}
            </p>
          </>
        ) : (
          <>
            {ourCases}
            <p className="mt-4 text-xs leading-5 text-subtle">
              {en
                ? "This is the mix of case files Wishwind has published. We chose these cases, so they don't reflect real crime statistics or trends."
                : "Wishwind가 정리해 공개한 사건 파일의 분포입니다. 우리가 고른 사건이라 실제 범죄 통계나 늘고 줄어드는 흐름을 뜻하지 않습니다."}
            </p>
          </>
        )}

        <p className="mt-4 border-t border-line pt-3 text-xs leading-5 text-subtle">
          {tab === "ours" ? (
            en ? "Source: Wishwind case files" : "출처: Wishwind 사건 기록"
          ) : (
            <>
              {en ? "Source" : "출처"}: {tab === "trend" ? (basis === "rate" ? (en ? SOURCE_EN.rate : CRIME_SOURCE) : en ? SOURCE_EN.count : POLICE_SOURCE) : en ? SOURCE_EN.recidivism : RECIDIVISM_SOURCE}.{" "}
              {en ? "Checked " : ""}{basis === "count" && tab === "trend" && police ? police.fetchedAt : CHECKED_ON}{en ? "." : " 확인."}{" "}
              <a href={SOURCE_URL[tab === "trend" ? basis : "recidivism"]} target="_blank" rel="noreferrer noopener" className="font-semibold text-jade-ink hover:text-foreground">
                {en ? "View the original data" : "원본 자료 보기"}
              </a>
            </>
          )}
        </p>
      </div>
    </section>
  );
}
