import { ThemeColorSync } from "@/components/common/ThemeColorSync";
import { ServiceWorkerRegister } from "@/components/common/ServiceWorkerRegister";
import { ThemeGuard } from "@/components/common/ThemeGuard";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { PageViewTracker } from "@/components/PageViewTracker";
import "@/app/globals.css";
import "@/app/case-reading.css";
import { LocaleProvider } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { INSTAGRAM_URL, SITE_DESCRIPTION, SITE_KEYWORDS, SITE_NAME, SITE_NAME_KO, SITE_TITLE_NAME, SITE_URL } from "@/lib/site";
import { HelpBar } from "@/components/help/HelpBar";
import { SiteTabBar } from "@/components/v2/SiteTabBar";
import { BaramongChat } from "@/components/baramong/BaramongChat";
import "@/components/home/v2/home-v2.css";
import "@/components/v2/page-v2.css";
import { AccountLink } from "@/components/home/AccountLink";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});


export const rootViewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#c9dcda" },
    { media: "(prefers-color-scheme: dark)", color: "#0e201e" },
  ],
};

export const rootMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_TITLE_NAME} - 사건을 기억하고 실종자가 돌아오길 바라는 곳`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  applicationName: SITE_NAME,
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: SITE_NAME_KO, statusBarStyle: "default" },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: SITE_TITLE_NAME,
    title: SITE_TITLE_NAME,
    description: SITE_DESCRIPTION,
    url: "/",
    images: [{ url: "/og-image.png?v=2", width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE_NAME,
    description: SITE_DESCRIPTION,
    images: ["/og-image.png?v=2"],
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },

  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,

    other: process.env.NAVER_SITE_VERIFICATION
      ? { "naver-site-verification": process.env.NAVER_SITE_VERIFICATION }
      : undefined,
  },
  formatDetection: { telephone: false },
  // Dark Reader 같은 다크 모드 확장 프로그램이 색을 뒤집지 않게 함
  other: { "darkreader-lock": "lock", "apple-mobile-web-app-capable": "yes" },
};

const jsonLd = (lang: Locale) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME_KO,
      alternateName: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: lang === "en" ? "en" : "ko-KR",
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME_KO,
      alternateName: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/icon.png`,
      sameAs: [INSTAGRAM_URL],
    },
  ],
});

/** 사이트·관리실 공통 문서 틀 (html·head·body). 사이트는 app/[locale]/layout, 관리실은 app/admin/layout에서 씀 */
export function RootDocument({ lang, children }: { lang: Locale; children: React.ReactNode }) {
  return (
    <html
      lang={lang}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* Pretendard 가변 폰트(동적 서브셋): 화면에 쓰인 글자 조각만 받아 와서 가벼움 */}
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        {/* 제목용 나눔명조 (카드뉴스와 같은 글꼴) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@700;800&display=swap" />
        {/* 첫 화면을 그리기 전에 실행해야 밤 화면에서 새로고침할 때 낮 색(로고 초록)이 먼저 번쩍이지 않음.
            next/script의 beforeInteractive는 인라인 코드를 self.__next_s에 넣어 두고 Next 스크립트가 다 받아진 뒤에야 실행해서
            첫 화면이 낮으로 그려졌음 → 진짜 인라인 <script>로 둠 (HTML을 읽는 즉시 실행, 그리기 전에 data-theme이 정해짐).
            언어를 바꿔 레이아웃을 브라우저에서 다시 그릴 때 개발 모드 콘솔에 경고가 날 수 있으나, 그때는 이미 테마가 적용돼 있어 동작에는 영향 없음 */}
        <script id="theme-init" dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <ThemeGuard />
        <LocaleProvider locale={lang}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(lang)) }} />
        <Suspense fallback={null}>
          <HelpBar accountLink={<Suspense fallback={null}><AccountLink /></Suspense>} />
        </Suspense>
        {children}
        {/* 휴대폰 하단 유리 탭바 (관리실에서는 그리지 않음) */}
        <Suspense fallback={null}>
          <SiteTabBar />
        </Suspense>
        <Suspense fallback={null}>
          <BaramongChat />
        </Suspense>
        <Suspense fallback={null}>
          <ThemeColorSync />
        </Suspense>
        <Suspense fallback={null}>
          <PageViewTracker />
        </Suspense>
        <Suspense fallback={null}>
          <ServiceWorkerRegister />
        </Suspense>
        </LocaleProvider>
      </body>
    </html>
  );
}
