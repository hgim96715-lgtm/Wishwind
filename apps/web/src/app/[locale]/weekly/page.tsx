import type { Metadata } from "next";
import { rootMetadata } from "@/components/common/RootDocument";
import { getLocale } from "@/i18n/server";
import { getCurrentWeekly } from "@/lib/weekly/api";
import Home from "../page";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const en = locale === "en";
  const pick = await getCurrentWeekly(locale);
  if (!pick) return { alternates: { canonical: en ? "/en" : "/" } };
  const title = `${en ? "This week's case file" : "이번 주의 사건 파일"}: ${pick.case.title}`;
  const description = `Q. ${pick.question}`;
  const images = [{ url: `/api/og/weekly?w=${pick.weekStart}${en ? "&locale=en" : ""}`, width: 1200, height: 630, alt: title }];
  return {
    title,
    description,
    alternates: { canonical: en ? "/en" : "/" },
    openGraph: { ...rootMetadata.openGraph, title, description, images, url: en ? "/en/weekly" : "/weekly" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default Home;
