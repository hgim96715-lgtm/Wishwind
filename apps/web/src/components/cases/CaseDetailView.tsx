import Image from "next/image";
import { ListenButton } from "./ListenButton";
import Link from "@/i18n/Link";
import { INVESTIGATION_TECHNIQUES } from "@/lib/briefing/techniques";
import { notFound } from "next/navigation";
import { LuArrowUpRight, LuGavel, LuMapPin } from "react-icons/lu";
import { ApiUnavailableError, getCase, getSimilarCases } from "@/lib/cases/api";
import { getT } from "@/i18n/server";
import type { Dictionary } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import {
  caseLabels,
  caseRoomCountry,
  formatCaseDate,
} from "@/lib/cases/labels";
import { detailText } from "@/lib/cases/detail-text";
import type { CaseDetail, Sentence, Suspect } from "@/lib/cases/types";
import { CaseActions } from "./CaseActions";
import { CaseChanges } from "./CaseChanges";
import { CaseNotes } from "./CaseNotes";
import { CaseTabs, type CaseTab } from "./CaseTabs";
import { Notice } from "./Notice";
import { RelatedPanel } from "./RelatedPanel";
import { SentenceVote } from "./SentenceVote";
import { ReviewStamp, StatusStamp } from "./StatusStamp";
import { TimelineView } from "./TimelineView";
import { SheetPending } from "./SheetPending";
import { SupportCard } from "@/components/support/SupportCard";
import { CaseFileLink } from "./CaseFileLink";
export { CaseDetailSkeleton } from "./CaseDetailSkeleton";

/** 개발 중에만 서버 실행 방법 같은 안내를 보여 줌 (배포 사이트에는 노출하지 않음) */
const IS_DEV = process.env.NODE_ENV === "development";

export async function CaseDetailView({ slug }: { slug: string }) {
  const { t, locale } = await getT();
  const c$ = t.cases;
  const L = caseLabels(locale);
  let data: CaseDetail | null;
  try {
    data = await getCase(slug, locale);
  } catch (error) {
    if (error instanceof ApiUnavailableError) {
      return (
        <Notice title={c$.apiDown}>
          {IS_DEV ? (
            <>
              API 서버가 꺼져 있는 것 같습니다. <code>pnpm dev:api</code>로 서버를 켠 뒤 새로고침해 주세요.
            </>
          ) : (
            c$.retryLater
          )}
        </Notice>
      );
    }
    throw error;
  }
  if (!data) notFound();

  const peopleCount =
    (data.victimCountNote ? 1 : data.victims.length) +
    data.suspects.length +
    (data.status === "SOLVED" ? sentencedSuspects(data).length : data.suspiciousCircumstances.length);

  const relatedCount =
    (data.relatedContents?.length ?? 0) +
    (data.sources?.filter((source) => ["COURT"].includes(source.type) && !(data.changes ?? []).some((c) => c.sourceUrl === source.url)).length ?? 0);

  // 내용이 없는 탭은 아예 만들지 않음. "아직 없습니다" 화면이 이어지면 비어 있는 사이트로 보이기 때문
  const tabs: CaseTab[] = ([
    { id: "overview", label: c$.tabs.overview, panel: <OverviewPanel data={data} t={t} locale={locale} /> },
    data.timeline.length > 0 && {
      id: "timeline",
      label: c$.tabs.timeline,
      count: data.timeline.length,
      panel: <TimelinePanel data={data} locale={locale} />,
    },
    {
      id: "people",
      label: c$.tabs.people,
      count: peopleCount || undefined,
      panel: <PeopleFactsPanel data={data} locale={locale} />,
    },
    data.unsolvedQuestions.length > 0 && {
      id: "questions",
      label: c$.tabs.questions,
      count: data.unsolvedQuestions.length,
      panel: <QuestionsPanel data={data} />,
    },
    relatedCount > 0 && {
      id: "related",
      label: c$.tabs.related,
      count: relatedCount,
      panel: <RelatedPanel data={data} locale={locale} />,
    },
    (data.changes?.length ?? 0) > 0 && {
      id: "changes",
      label: c$.tabs.changed,
      count: data.changes!.length,
      panel: <CaseChanges items={data.changes!} caseSlug={data.slug} locale={locale} flat />,
    },
  ] as (CaseTab | false)[]).filter((tab): tab is CaseTab => tab !== false);

  return (
    <article className="case-detail">
      <header className="pb-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
          <StatusStamp status={data.status} closure={data.closure} locale={locale} className="!rotate-0" />
          <span>{L.category[data.category]}</span>
          <span>{L.country[caseRoomCountry(data.country)]}</span>
        </div>
        <h1 className="mt-4 font-display text-[clamp(1.85rem,5.5vw,2.7rem)] font-extrabold leading-[1.25] tracking-[-0.02em] break-keep">{data.title}</h1>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-subtle">
          <span>{formatCaseDate(data.occurredAt, data.occurredAtPrecision, "UTC", locale)}</span>
          {data.location && <span>{data.location}</span>}
        </p>
        {locale === "en" && (
          <p className="mt-3 max-w-2xl text-xs leading-5 text-subtle">
            {data.translated
              ? "Machine-translated from the Korean original. If anything reads wrong, please let us know."
              : "This case file hasn't been translated yet, so it's shown in Korean for now."}
          </p>
        )}
        <div className="mt-5">
          <CaseActions slug={data.slug} title={data.title} />
        </div>
        <div className="mt-3">
          <ListenButton slug={data.slug} version={locale === "en" ? null : data.audioVersion} />
        </div>
      </header>

      <CaseTabs tabs={tabs} />
      <NextCases category={data.category} slug={data.slug} title={c$.nextTitle} locale={locale} />
      <SupportCard lang={locale === "en" ? "en" : "ko"} variant="case" className="mt-12" />
      <CaseFeedbackLinks slug={data.slug} t={t} />
    </article>
  );
}

/** 다 읽은 뒤 이어서 볼 같은 유형 사건 */
async function NextCases({ category, slug, title, locale }: { category: string; slug: string; title: string; locale: Locale }) {
  const items = await getSimilarCases(category, slug, 3, locale);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="next-cases-title" className="mt-16 border-t border-line pt-10">
      <h2 id="next-cases-title" className="font-display text-xl font-extrabold">{title}</h2>
      <ul className="mt-5 grid gap-3">
        {items.map((c) => (
          <li key={c.slug}>
            <CaseFileLink
              slug={c.slug}
              className="group flex items-center gap-4 rounded-2xl bg-surface px-5 py-4 transition-colors hover:bg-foreground hover:text-background"
            >
              <span className="w-12 shrink-0 font-display text-lg font-extrabold tabular-nums opacity-70">{c.occurredAt ? new Date(c.occurredAt).getUTCFullYear() : "—"}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug break-keep">{c.title}</span>
                <span className="mt-0.5 line-clamp-2 text-sm opacity-70">{c.summary}</span>
              </span>
              <LuArrowUpRight aria-hidden className="size-5 shrink-0 opacity-60" />
              <SheetPending title={c.title} />
            </CaseFileLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 사건마다 정정·삭제 요청으로 바로 이어지는 길. 유족이나 당사자가 연락처를 찾아 헤매지 않게 함 */
function CaseFeedbackLinks({ slug, t }: { slug: string; t: Dictionary }) {
  const c$ = t.cases;
  const q = encodeURIComponent(slug);
  return (
    <aside aria-label={c$.fixLabel} className="mt-14 flex flex-col gap-4 rounded-2xl bg-surface p-5 sm:flex-row sm:items-center sm:gap-5 sm:p-6">
      <Image src="/images/rooms/contact-character.webp" alt="" width={128} height={128} unoptimized className="size-14 shrink-0 object-contain" />
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg font-extrabold">{c$.fixTitle}</p>
        <p className="mt-1 text-sm leading-6 text-muted break-keep">
          {c$.fixBody}{" "}
          <Link href="/principles" className="font-semibold text-jade-ink hover:text-foreground">{c$.principles}</Link>
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <Link href={`/contact?case=${q}&kind=correction`} className="inline-flex min-h-10 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90">{c$.correction}</Link>
        <Link href={`/contact?case=${q}&kind=removal`} className="inline-flex min-h-10 items-center rounded-full border border-line px-4 text-sm font-semibold transition-colors hover:bg-background">{c$.removal}</Link>
      </div>
    </aside>
  );
}

// ─── 탭 패널 (서버 컴포넌트) ───

/** 판결이 있는 가해자와 대표 판결(확정 판결, 없으면 가장 최근 판결) */
function sentencedSuspects(data: CaseDetail) {
  return data.suspects.flatMap((suspect) => {
    const sentence =
      suspect.sentences.find((s) => s.isFinal) ?? suspect.sentences.at(-1);
    return sentence ? [{ suspect, sentence }] : [];
  });
}

function SentenceList({ sentences, locale }: { sentences: Sentence[]; locale: Locale }) {
  const L = caseLabels(locale);
  const tx = detailText(locale);
  return (
    <ul className="space-y-2">
      {sentences.map((sen) => (
        <li key={sen.id} className="flex gap-3 text-sm">
          <LuGavel aria-hidden className="mt-0.5 size-4 shrink-0 text-subtle" />
          <div>
            <p>
              <span className="font-semibold">
                {L.court[sen.courtLevel]}
                {sen.isFinal && tx.final}
              </span>{" "}
              {sen.penalty ?? L.sentence[sen.type]}
            </p>
            {sen.verdict && <p className="mt-0.5 leading-6 text-muted">{sen.verdict}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

function FinalSentenceCard({
  suspect,
  sentence,
  canVote,
  locale,
}: {
  suspect: Suspect;
  sentence: Sentence;
  canVote: boolean;
  locale: Locale;
}) {
  const L = caseLabels(locale);
  const tx = detailText(locale);
  const court = sentence.courtName ?? L.court[sentence.courtLevel];
  const history = suspect.sentences.filter((s) => s.id !== sentence.id);
  const meta = [
    suspect.name ?? suspect.alias ?? tx.unknownPerson,
    court,
    sentence.decidedAt ? formatCaseDate(sentence.decidedAt, "DAY", "UTC", locale) : null,
  ].filter(Boolean).join(" · ");
  return (
    <section
      aria-label={sentence.isFinal ? tx.finalSentence : tx.latestRuling}
      style={{ borderRadius: "0.75rem", border: "1px solid var(--line)", background: "var(--surface)", padding: "14px" }}
    >
      <p style={{ fontSize: "18px", fontWeight: 800, lineHeight: 1.3, letterSpacing: "-0.02em" }}>
        {sentence.penalty ?? L.sentence[sentence.type]}
      </p>
      <p style={{ fontSize: "13px", color: "var(--muted)", marginTop: "4px" }}>{meta}</p>
      {canVote && sentence.isFinal && sentence.type !== "ACQUITTAL" && (
        <SentenceVote sentenceId={sentence.id} compact />
      )}
      {history.length > 0 && (
        <div style={{ marginTop: "12px", borderTop: "1px solid var(--line)", paddingTop: "12px" }}>
          <h3 style={{ fontSize: "12px", fontWeight: 600, color: "var(--muted)", marginBottom: "8px" }}>{tx.trialHistory}</h3>
          <SentenceList sentences={history} locale={locale} />
        </div>
      )}
    </section>
  );
}

function SentencePanel({ data, locale }: { data: CaseDetail; locale: Locale }) {
  const sentences = sentencedSuspects(data);
  if (sentences.length === 0) return <Empty>{detailText(locale).noSentence}</Empty>;
  return (
    <div className="space-y-5">
      {sentences.map(({ suspect, sentence }) => (
        <FinalSentenceCard
          key={sentence.id}
          suspect={suspect}
          sentence={sentence}
          canVote={!data.unpublished}
          locale={locale}
        />
      ))}
    </div>
  );
}

function OverviewPanel({ data, t, locale }: { data: CaseDetail; t: Dictionary; locale: Locale }) {
  const r = t.cases.record;
  const L = caseLabels(locale);
  const victimValue =
    data.victims.length === 0 && data.victimCountNote
      ? data.victimCountNote
      : r.people(data.victims.length);
  const blocks = data.overview?.split(/\n\s*\n/).flatMap((raw) => {
    const trimmed = raw.trim();
    const heading = trimmed.match(/^##\s+(.+)\n?/);
    const body = heading ? trimmed.slice(heading[0].length).trim() : trimmed;
    const sentences = body.match(/[^.!?。！？]+[.!?。！？]+(?:[”’"\']+)?(?=\s|$)|[\s\S]+$/g) ?? [];
    const groups: string[] = [];
    if (sentences.length < 4) groups.push(body);
    else for (let i = 0; i < sentences.length; i += 3) groups.push(sentences.slice(i, i + 3).join(" ").trim());
    return groups.filter(Boolean).map((text, i) => ({ heading: i === 0 ? heading?.[1] : undefined, text }));
  });
  const FOLD_AT = 3;
  const folded = blocks && blocks.length > FOLD_AT + 1 && !blocks.some((block) => block.heading);
  const shown = folded ? blocks.slice(0, FOLD_AT) : blocks;
  const rest = folded ? blocks.slice(FOLD_AT) : [];
  const renderBlock = (block: { heading?: string; text: string }, index: number) => (
    <div key={index} className="space-y-2">
      {block.heading && <h3 className="font-display text-base font-extrabold leading-7 text-brand-fg sm:text-lg">{block.heading}</h3>}
      <p className="whitespace-pre-line break-words">{block.text}</p>
    </div>
  );
  return (
    <div className="space-y-6">
      {data.summary && <p className="text-base font-medium leading-7 text-foreground sm:text-lg sm:leading-8">{data.summary}</p>}
      {data.imageData && data.imageAlt && (
        <figure className="max-w-sm overflow-hidden rounded-xl border border-line bg-surface p-3 sm:p-4">
          <Image src={data.imageData} alt={data.imageAlt} width={900} height={900} unoptimized className="h-auto w-full rounded-lg object-contain" />
          {(data.imageCredit || data.imageSourceUrl) && <figcaption className="mt-3 text-xs leading-5 text-muted">
            {data.imageCredit}{data.imageCredit && data.imageSourceUrl && " · "}
            {data.imageSourceUrl && <a href={data.imageSourceUrl} target="_blank" rel="noreferrer noopener" className="font-semibold text-jade-ink hover:text-foreground">{t.cases.imageSource}</a>}
          </figcaption>}
        </figure>
      )}
      {/* 카드뉴스처럼 모눈 종이에 적어 테이프로 붙인 기록 카드 (밤에도 종이색 그대로) */}
      <figure className="record-card relative max-w-xl -rotate-[0.6deg] rounded-[4px] bg-[#f6efe0] px-6 pb-5 pt-7 text-[#3d3428] shadow-[0_18px_36px_-20px_rgb(30_20_10/0.6)] [background-image:linear-gradient(rgb(120_100_70/0.08)_1px,transparent_1px),linear-gradient(90deg,rgb(120_100_70/0.08)_1px,transparent_1px)] [background-size:22px_22px] motion-reduce:rotate-0 sm:px-8">
        <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-[1.5deg] rounded-[2px] bg-[#dccaa5]/85" />
        <figcaption className="font-display text-sm font-extrabold text-[#7a6a52]">{r.card}</figcaption>
        <dl className="mt-2 divide-y divide-dashed divide-[#cdbf9f] text-[0.9375rem]">
          <RecordRow label={r.when} value={formatCaseDate(data.occurredAt, data.occurredAtPrecision, "UTC", locale)} />
          {data.location && <RecordRow label={r.place} value={data.location} />}
          <RecordRow label={r.country} value={L.country[caseRoomCountry(data.country)]} />
          <RecordRow label={r.category} value={L.category[data.category]} />
          <RecordRow label={r.victims} value={victimValue} />
        </dl>
      </figure>
      {shown && shown.length > 0 && (
        <div className="max-w-3xl space-y-4 text-[0.9375rem] leading-8 text-muted sm:text-base sm:leading-8">
          {shown.map(renderBlock)}
          {rest.length > 0 && (
            <details className="group space-y-4">
              <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full border border-line px-4 py-1.5 text-sm font-semibold text-foreground transition-colors hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand group-open:hidden [&::-webkit-details-marker]:hidden">
                {locale === "en" ? "Keep reading" : "이어서 읽기"}
              </summary>
              {rest.map((block, index) => renderBlock(block, FOLD_AT + index))}
            </details>
          )}
        </div>
      )}
      {data.overviewLinkLabel && data.overviewLinkUrl && (
        <div className="max-w-3xl border-l-2 border-brand/60 py-2 pl-5 sm:pl-6">
          <a href={data.overviewLinkUrl} target="_blank" rel="noopener noreferrer" className="group inline-flex max-w-full items-start gap-1.5 text-sm font-medium leading-6 text-foreground transition-colors hover:text-brand hover:decoration-brand focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand sm:text-base">
            <span className="min-w-0 break-words">{data.overviewLinkLabel}</span>
            <LuArrowUpRight aria-hidden className="mt-1 size-4 shrink-0 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            <span className="sr-only">{t.cases.newWindow}</span>
          </a>
        </div>
      )}
      <CaseTechniques slug={data.slug} locale={locale} />
      <RecentNews data={data} locale={locale} />
    </div>
  );
}

function RecordRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-4 py-2.5">
      <dt className="w-20 shrink-0 text-xs text-[#8a7b63]">{label}</dt>
      <dd className="min-w-0 break-words font-semibold leading-6">{value}</dd>
    </div>
  );
}

/** 철자를 고치기 전 slug로도 같은 기술을 찾음 */
const TECH_SLUG_ALIAS: Record<string, string> = { "jacqueline-dunlevy-murder": "jacqueline-dunleavy-murder" };

/** 이 사건과 이어진 수사 기술 (사건 기록실 '사건을 푸는 기술'에 있던 설명을 해당 사건 안으로 옮김) */
function CaseTechniques({ slug, locale }: { slug: string; locale: Locale }) {
  const tx = detailText(locale);
  const key = TECH_SLUG_ALIAS[slug] ?? slug;
  const techs = INVESTIGATION_TECHNIQUES.filter((t) => t.caseSlugs.includes(key));
  if (techs.length === 0) return null;
  return (
    <section aria-label={tx.techTitle} className="space-y-3">
      <h3 className="text-sm font-semibold">{tx.techTitle}</h3>
      {techs.map((t) => (
        <details key={t.id} className="group rounded-xl bg-background/60 p-4">
          <summary className="cursor-pointer list-none">
            <span className="flex items-center justify-between gap-3">
              <span className="rounded-md bg-surface px-1.5 py-0.5 text-[0.6875rem] font-semibold text-jade-ink">{t.badge}</span>
              <span aria-hidden className="text-xs text-subtle group-open:hidden">{tx.more}</span>
              <span aria-hidden className="hidden text-xs text-subtle group-open:inline">{tx.less}</span>
            </span>
            <span className="mt-2 block font-semibold leading-snug break-keep">{t.title}</span>
            <span className="mt-1 block text-sm leading-6 text-muted break-keep">{t.definition}</span>
          </summary>
          <p className="mt-3 text-sm leading-7 text-muted">{t.detail}</p>
          {t.link && (
            <Link href={t.link.href} className="mt-2 inline-block text-sm font-medium text-jade-ink">
              {t.link.label}
            </Link>
          )}
        </details>
      ))}
    </section>
  );
}

/** 관리실에서 이 사건에 연결해 공개한 최근 기사. 수사·재판 중인 사건이 어떻게 이어지는지 보여 줌 */
function RecentNews({ data, locale }: { data: CaseDetail; locale: Locale }) {
  const tx = detailText(locale);
  const items = data.newsItems ?? [];
  if (items.length === 0) return null;
  return (
    <section aria-label={tx.news} className="rounded-xl border border-line bg-surface p-4">
      <h3 className="text-sm font-semibold">{tx.news}</h3>
      <ul className="mt-2 space-y-2">
        {items.map((n) => (
          <li key={n.id} className="text-sm leading-6">
            <a href={n.url} target="_blank" rel="noreferrer noopener" className="transition-opacity hover:opacity-70">
              {locale === "en" ? n.title : (n.titleKo ?? n.title)}
            </a>
            <span className="ml-1.5 text-xs text-subtle">
              {n.publisher}
              {n.publishedAt && ` · ${formatCaseDate(n.publishedAt, "DAY", "Asia/Seoul", locale)}`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TimelinePanel({ data, locale }: { data: CaseDetail; locale: Locale }) {
  if (data.timeline.length === 0) return <Empty>{detailText(locale).noTimeline}</Empty>;
  return <TimelineView items={data.timeline} location={data.location} />;
}

/** API가 공개 조건을 통과한 가해자에게만 신상공개 정보를 내려줌 */
function SuspectDisclosure({ suspect, locale }: { suspect: Suspect; locale: Locale }) {
  if (!suspect.identityDisclosedAt) return null;
  const tx = detailText(locale);
  return (
    <div className="mt-3 flex items-start gap-3">
      {suspect.photoUrl && (
        <Image
          src={suspect.photoUrl}
          alt={tx.photoAlt(suspect.name ?? suspect.alias ?? tx.perpetrator)}
          width={96}
          height={120}
          unoptimized
          className="h-30 w-24 shrink-0 rounded-lg border border-line object-cover"
        />
      )}
      <div className="text-xs leading-5 text-subtle">
        <p>
          {tx.disclosed}{formatCaseDate(suspect.identityDisclosedAt, "DAY", "UTC", locale)} (
          {suspect.identityDisclosureAgency})
        </p>
        {suspect.photoUrl && suspect.photoSourceAgency && (
          <p>{tx.photoSource}{suspect.photoSourceAgency}</p>
        )}
      </div>
    </div>
  );
}

/** 익명 번호형 피해자 판별: "부상 피해자 1", "사망한 어린이 2" 등 일반명사+숫자 패턴 */
const ANON_VICTIM_RE = /(피해자|어린이|아동|희생자|학생|승객|시민|주민|사망자|부상자)\s*\d+$/;
function isAnonNumbered(v: { name: string | null; alias: string | null }) {
  const text = (v.name ?? v.alias ?? "").trim();
  if (!text) return true;
  return ANON_VICTIM_RE.test(text);
}

/** 피해자 · 가해자 · 의심 정황(또는 형량) 통합 패널 */
function PeopleFactsPanel({ data, locale }: { data: CaseDetail; locale: Locale }) {
  const L = caseLabels(locale);
  const tx = detailText(locale);
  const hasVictims = data.victims.length > 0 || !!data.victimCountNote;
  const hasSuspects = data.suspects.length > 0;
  const hasCircumstances = data.suspiciousCircumstances.length > 0;
  const isSolved = data.status === "SOLVED";
  const sentenced = sentencedSuspects(data);

  // 익명 번호형 피해자 ↔ 실명/역할 피해자 분류
  const anonVictims = data.victims.filter(isAnonNumbered);
  const namedVictims = data.victims.filter((v) => !isAnonNumbered(v));

  // 익명 피해자 상태별 집계
  const anonCounts: Partial<Record<string, number>> = {};
  for (const v of anonVictims) {
    anonCounts[v.status] = (anonCounts[v.status] ?? 0) + 1;
  }
  const anonSummary = Object.entries(anonCounts)
    .map(([st, n]) => tx.countOf(tx.statusShort[st] ?? st, n ?? 0))
    .join(" · ");

  return (
    <div className="space-y-8">
      <section aria-labelledby="section-victims">
        <h3 id="section-victims" className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-subtle">
          {tx.victims}
        </h3>
        {!hasVictims ? (
          <Empty>{tx.noVictims}</Empty>
        ) : (
          <>
            {data.victimCountNote && (
              <p className="mb-3 rounded-xl border border-line bg-surface p-4 text-sm font-semibold">
                {tx.victimCount}{data.victimCountNote}
              </p>
            )}
            {anonSummary && (
              <p className="mb-3 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-semibold">
                {anonSummary}
              </p>
            )}
            {namedVictims.length > 0 && (
              <ul className="divide-y divide-line rounded-xl border border-line bg-surface overflow-hidden">
                {namedVictims.map((v) => (
                  <li key={v.id} className="px-4 py-3">
                    <p className="font-semibold text-sm">
                      {v.name ?? v.alias ?? tx.nameWithheld}
                      {v.age !== null && (
                        <span className="ml-1.5 font-normal text-subtle">{tx.ageAtTime(v.age)}</span>
                      )}
                      <span className="ml-2 text-xs font-normal text-subtle">{L.victim[v.status]}</span>
                    </p>
                    {v.description && (
                      <p className="mt-1 text-xs leading-5 text-muted">{v.description}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
      <section aria-labelledby="section-suspects">
        <h3 id="section-suspects" className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-subtle">
          {tx.suspects}
        </h3>
        {!hasSuspects ? (
          <Empty>{tx.noSuspects}</Empty>
        ) : (
          <ul className="space-y-3">
            {data.suspects.map((s) => {
              const rep = sentencedSuspects(data).find((x) => x.suspect.id === s.id);
              return (
                <li key={s.id} className="rounded-xl border border-line bg-surface p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold">{s.name ?? s.alias ?? tx.unknownPerson}</p>
                    <span className="rounded-full bg-line/60 px-2.5 py-0.5 text-xs text-muted">
                      {L.suspect[s.status]}
                    </span>
                  </div>
                  <SuspectDisclosure suspect={s} locale={locale} />
                  {s.charges && (
                    <p className="mt-2 text-sm">
                      <span className="text-subtle">{tx.charges}</span>
                      {s.charges}
                    </p>
                  )}
                  {s.description && (
                    <p className="mt-1 text-sm leading-6 text-muted">{s.description}</p>
                  )}
                  {s.sentences.length > 0 && (
                    <div className="mt-4 border-t border-line pt-3">
                      <SentenceList
                        sentences={
                          isSolved && rep
                            ? [{ ...rep.sentence, verdict: null }]
                            : s.sentences
                        }
                        locale={locale}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {isSolved && sentenced.length > 0 && (
        <section aria-labelledby="section-sentence">
          <h3 id="section-sentence" className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-subtle">
            {tx.finalSentence}
          </h3>
          <div className="space-y-5">
            {sentenced.map(({ suspect, sentence }) => (
              <FinalSentenceCard
                key={sentence.id}
                suspect={suspect}
                sentence={sentence}
                canVote={!data.unpublished}
                locale={locale}
              />
            ))}
          </div>
        </section>
      )}
      {!isSolved && (
        <section aria-labelledby="section-circumstances">
          <h3 id="section-circumstances" className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-subtle">
            {tx.circumstances}
          </h3>
          {!hasCircumstances ? (
            <Empty>{tx.noCircumstances}</Empty>
          ) : (
            <ul className="space-y-3">
              {data.suspiciousCircumstances.map((c) => (
                <li
                  key={c.id}
                  className="rounded-xl border border-line bg-surface p-4 shadow-[2px_2px_0_rgb(47_44_40/0.06)]"
                >
                  <p className="font-semibold">📌 {c.title}</p>
                  {c.description && <p className="mt-1 text-sm leading-6 text-muted">{c.description}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function QuestionsPanel({ data }: { data: CaseDetail }) {
  return (
    <CaseNotes
      slug={data.slug}
      solved={data.status === "SOLVED"}
      questions={data.unsolvedQuestions.slice(0, 1)}
      readOnly={data.unpublished}
    />
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-subtle">
      {children}
    </p>
  );
}


