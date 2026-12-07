import type { ReactNode } from "react";

export function Badge({ children, color }: { children: ReactNode; color: string }) {
  return (
    <span
      className="inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-bold whitespace-nowrap"
      style={{ color, borderColor: `${color}66`, backgroundColor: `${color}12` }}
    >
      {children}
    </span>
  );
}

/** 서류 첫 장 제목: 명조 제목 + 장부 이중선 */
export function PageTitle({ title, description }: { title: string; description?: string }) {
  return (
    <header className="mb-6 md:mb-8">
      <h1 className="font-display text-[clamp(1.6rem,4vw,2.4rem)] font-extrabold leading-tight tracking-[-0.01em] break-keep">{title}</h1>
      {description && <p className="mt-1.5 max-w-2xl text-[13px] leading-6 text-muted break-keep md:text-sm">{description}</p>}
      <hr className="ad-rule mt-4 md:mt-5" />
    </header>
  );
}

/** 긴 페이지를 덩어리로 나누는 이름표 */
export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="ad-section">{children}</h2>;
}

/** 책상 위에 올려 둔 서류 한 장 */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`ad-card p-4 sm:p-6 ${className}`}>{children}</section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-line px-4 py-10 text-center text-sm text-subtle">{children}</p>;
}

export function Skeleton() {
  return (
    <div className="space-y-3" aria-busy>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-lg bg-line/50" />
      ))}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-lg border border-brand/40 bg-brand/5 px-4 py-3 text-sm text-clay-ink">
      {message}
    </p>
  );
}

/** admin-input: select 화살표와 날짜 달력 버튼을 같은 오른쪽 위치에 맞춤 (globals.css) */
export const inputClass =
  "admin-input w-full rounded-md border border-line bg-white/60 px-3 py-2 text-sm outline-none focus:border-foreground/50";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-subtle">{hint}</span>}
    </label>
  );
}

/** 상단 탭 형태 필터 링크 */
export function FilterTabs({
  items,
  current,
}: {
  items: { href: string; label: string; key: string; count?: number }[];
  current: string;
}) {
  return (
    <nav className="mb-5 flex flex-wrap gap-1.5">
      {items.map((item) => (
        <a
          key={item.key}
          href={item.href}
          aria-current={item.key === current ? "page" : undefined}
          className="ad-chip"
        >
          {item.label}
          {item.count !== undefined && <span className="ml-1 opacity-70">{item.count}</span>}
        </a>
      ))}
    </nav>
  );
}
