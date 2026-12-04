import { Suspense } from "react";
import { AccountLink } from "@/components/home/AccountLink";
import { HomeMobileHeader } from "@/components/home/HomeContent";
import { HomeLangProvider } from "@/components/home/HomeLangContext";
import { AccountLinkSkeleton } from "@/components/home/HomeSkeletons";

/** 홈과 같은 모바일 헤더. 로그인 상태는 서버에서 불러온다. */
export function MobileSiteHeader({ overlay = false }: { overlay?: boolean } = {}) {
  return (
    <HomeLangProvider>
      <HomeMobileHeader
        overlay={overlay}
        accountLink={<Suspense fallback={<AccountLinkSkeleton />}><AccountLink /></Suspense>}
      />
    </HomeLangProvider>
  );
}
