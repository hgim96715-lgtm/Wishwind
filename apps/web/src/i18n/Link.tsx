"use client";

import NextLink from "next/link";
import { type ComponentProps, forwardRef } from "react";
import { localizePath } from "@/i18n/config";
import { useLocale } from "@/i18n/client";
import type { Locale } from "@/i18n/config";

/**
 * next/link와 똑같이 쓰되, 영어 페이지에서는 사이트 안 주소에 자동으로 /en을 붙임.
 * (한국어 페이지에서는 주소를 바꾸지 않음)
 */
type Props = ComponentProps<typeof NextLink> & { locale?: Locale };

const Link = forwardRef<HTMLAnchorElement, Props>(function Link({ href, locale: forced, ...props }, ref) {
  const current = useLocale();
  const locale = forced ?? current;
  const target = typeof href === "string" ? localizePath(href, locale) : href.pathname ? { ...href, pathname: localizePath(href.pathname, locale) } : href;
  return <NextLink ref={ref} href={target} {...props} />;
});

export default Link;
