import type { Metadata } from "next";
import { rootMetadata } from "@/components/common/RootDocument";
import { getLocale } from "@/i18n/server";
import { getCurrentWeekly } from "@/lib/weekly/api";
import Home from "../page";

export async function generateMetadata(): Promise<Metadata> {
  if ((await getLocale()) === "en") return { alternates: { canonical: "/en" } };
  const pick = await getCurrentWeekly();
  if (!pick) return { alternates: { canonical: "/" } };
  const title = `이번 주의 사건 파일: ${pick.case.title}`;
  const description = `Q. ${pick.question}`;
  const images = [{ url: `/api/og/weekly?w=${pick.weekStart}`, width: 1200, height: 630, alt: title }];
  return {
    title,
    description,
    alternates: { canonical: "/" },
    openGraph: { ...rootMetadata.openGraph, title, description, images, url: "/weekly" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default Home;
