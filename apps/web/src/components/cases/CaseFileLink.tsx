"use client";

import { useRouter } from "next/navigation";
import { useTransition, type ComponentProps, type MouseEvent } from "react";
import Link from "@/i18n/Link";
import { localizePath } from "@/i18n/config";
import { useLocale } from "@/i18n/client";
import { CaseFileLinkPending } from "./file-link-pending";

type Props = Omit<ComponentProps<typeof Link>, "href"> & { slug: string; keepParams?: boolean };

/**
 * 링크 주소는 정식 사건 주소(/cases/슬러그)라 검색 로봇·새 탭·링크 복사가 정식 주소를 따름.
 * 일반 클릭만 가로채 사건 기록실 위 서류철(?file=)로 엶. 여는 동안은 안쪽 SheetPending이 임시 시트를 띄움.
 */
export function CaseFileLink({ slug, keepParams = false, scroll = false, onClick, children, ...props }: Props) {
  const router = useRouter();
  const locale = useLocale();
  const [pending, startTransition] = useTransition();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (props.target && props.target !== "_self") return;
    e.preventDefault();
    const next = new URLSearchParams(keepParams ? window.location.search : "");
    next.set("file", slug);
    startTransition(() => router.push(localizePath(`/cases?${next.toString()}`, locale), { scroll }));
  };

  return (
    <Link {...props} href={`/cases/${encodeURIComponent(slug)}`} scroll={scroll} onClick={handleClick}>
      <CaseFileLinkPending.Provider value={pending}>{children}</CaseFileLinkPending.Provider>
    </Link>
  );
}
