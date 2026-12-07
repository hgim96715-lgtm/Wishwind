import Link from "@/i18n/Link";
import { LuChevronDown, LuSearch, LuX } from "react-icons/lu";
import { COUNTRY_ORDER, caseLabels } from "@/lib/cases/labels";
import { getT } from "@/i18n/server";
import { localizePath } from "@/i18n/config";
import { hasActiveFilters, type CaseFilters } from "@/lib/cases/filters";
import type { CaseCategory, CaseStampKey } from "@/lib/cases/types";

/** 영화·다큐를 보고 온 사람이 바로 찾을 수 있게 관련 콘텐츠 종류·플랫폼으로 좁힘 */
const RELATED_OPTIONS = ["any", "movie", "documentary", "netflix", "youtube", "prime", "disney", "book"] as const;

/**
 * 검색·필터 폼. 일반 GET 폼이라 JS 없이도 동작함 → 제출하면 /cases?q=...로 이동하고
 * 서버가 그 쿼리로 다시 렌더링함. 필터 상태가 URL에 남아서 공유·뒤로가기가 자연스러움.
 * key로 현재 쿼리를 넘겨서, 뒤로가기로 URL이 바뀌면 입력값도 그 URL 기준으로 다시 채워짐.
 */
export async function CaseFiltersForm({ filters }: { filters: CaseFilters }) {
  const { t, locale } = await getT();
  const c$ = t.cases;
  const L = caseLabels(locale);
  const active = hasActiveFilters(filters);
  return (
    <form
      key={JSON.stringify(filters)}
      action={localizePath("/cases", locale)}
      method="get"
      role="search"
      className="rounded-2xl bg-surface p-3 shadow-[0_20px_40px_-24px_rgb(5_8_20/0.6)] sm:p-4"
    >
      <div className="flex gap-2">
      <label className="relative block flex-1">
        <span className="sr-only">{c$.search}</span>
        <LuSearch
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle"
        />
        <input
          type="search"
          name="q"
          defaultValue={filters.q}
          maxLength={100}
          placeholder={c$.searchPlaceholder}
          className="w-full min-w-0 text-ellipsis rounded-xl border border-line bg-background py-3 pr-3 pl-10 text-[0.9375rem] outline-none placeholder:text-subtle focus:border-foreground/40"
        />
      </label>
        <button type="submit" className="shrink-0 rounded-xl bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90">
          {c$.find}
        </button>
      </div>

      <details className="group mt-2" open={!!(filters.country || filters.category || filters.status || filters.related || filters.yearFrom || filters.yearTo)}>
        <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1 px-1 text-sm font-medium text-muted hover:text-foreground">
          {c$.filters}
          <LuChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
        </summary>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-[repeat(4,minmax(8rem,1fr))_auto_auto]">
        <Select name="country" label={c$.country} allLabel={c$.allOf(c$.country)} value={filters.country}>
          {COUNTRY_ORDER.map((c) => (
            <option key={c} value={c}>
              {L.country[c]}
            </option>
          ))}
        </Select>
        <Select name="category" label={c$.category} allLabel={c$.allOf(c$.category)} value={filters.category}>
          {(Object.keys(L.category) as CaseCategory[]).map((c) => (
            <option key={c} value={c}>
              {L.category[c]}
            </option>
          ))}
        </Select>
        <Select name="status" label={c$.status} allLabel={c$.allOf(c$.status)} value={filters.status}>
          {(Object.keys(L.stamp) as CaseStampKey[]).filter((s) => s !== "IN_PROGRESS" && s !== "ON_TRIAL").map((s) => (
            <option key={s} value={s}>
              {L.stamp[s].label}
            </option>
          ))}
        </Select>

        <Select name="related" label={c$.related} allLabel={c$.allOf(c$.related)} value={filters.related}>
          {RELATED_OPTIONS.map((o) => (
            <option key={o} value={o}>
              {c$.relatedOptions[o]}
            </option>
          ))}
        </Select>

        <fieldset className="col-span-2 flex items-center gap-1.5 lg:col-span-1">
          <legend className="sr-only">{c$.year}</legend>
          <YearInput name="yearFrom" label={c$.yearFromLabel} placeholder={c$.yearFrom} value={filters.yearFrom} />
          <span aria-hidden className="text-subtle">~</span>
          <YearInput name="yearTo" label={c$.yearToLabel} placeholder={c$.yearTo} value={filters.yearTo} />
        </fieldset>

        <div className="col-span-2 flex gap-2 sm:col-span-1">
          <button
            type="submit"
            className="flex-1 rounded-xl border border-line px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors hover:bg-foreground hover:text-background lg:flex-none"
          >
            {c$.apply}
          </button>
          {active && (
            <Link
              href="/cases"
              className="inline-flex items-center gap-1 rounded-xl border border-line px-3 py-2 text-sm whitespace-nowrap text-muted transition-colors hover:text-foreground"
            >
              <LuX aria-hidden className="size-4" />
              {c$.reset}
            </Link>
          )}
        </div>
      </div>
      </details>
    </form>
  );
}

function Select({
  name,
  label,
  allLabel,
  value,
  children,
}: {
  name: string;
  label: string;
  allLabel: string;
  value?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      {/* 브라우저 기본 화살표는 위치·모양이 OS마다 달라서 숨기고 아이콘으로 그림 */}
      <select
        name={name}
        defaultValue={value ?? ""}
        className="w-full min-w-0 cursor-pointer appearance-none truncate rounded-xl border border-line bg-background py-2 pr-9 pl-3 text-sm outline-none focus:border-brand/50"
      >
        <option value="">{allLabel}</option>
        {children}
      </select>
      <LuChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle"
      />
    </label>
  );
}

function YearInput({ name, label, placeholder, value }: { name: string; label: string; placeholder: string; value?: string }) {
  return (
    <label className="block flex-1">
      <span className="sr-only">{label}</span>
      <input
        type="number"
        name={name}
        defaultValue={value}
        min={1800}
        max={2100}
        inputMode="numeric"
        placeholder={placeholder}
        className="w-full min-w-0 rounded-xl border border-line bg-background px-3 py-2 text-sm outline-none placeholder:text-subtle focus:border-brand/50 lg:w-28"
      />
    </label>
  );
}
