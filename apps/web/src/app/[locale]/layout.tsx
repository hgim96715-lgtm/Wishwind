import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RootDocument, rootMetadata, rootViewport } from "@/components/common/RootDocument";
import { hasLocale, locales } from "@/i18n/config";
import { SITE_NAME } from "@/lib/site";

export const viewport = rootViewport;

const EN_DESCRIPTION = "Wishwind remembers past crimes and missing-person cases, and keeps the faces of people still missing in view, until they come home.";

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (locale !== "en") return rootMetadata;
  return {
    ...rootMetadata,
    title: { default: `${SITE_NAME} - Remembering cases, waiting for the missing`, template: `%s | ${SITE_NAME}` },
    description: EN_DESCRIPTION,
    manifest: "/manifest-en.webmanifest",
    openGraph: { ...rootMetadata.openGraph, locale: "en_US", description: EN_DESCRIPTION, url: "/en" },
    twitter: { ...rootMetadata.twitter, description: EN_DESCRIPTION },
  };
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  return <RootDocument lang={locale}>{children}</RootDocument>;
}
