import type { Metadata } from "next";
import Image from "next/image";
import { LoginForm } from "./LoginForm";
import "@/components/admin/admin.css";

export const metadata: Metadata = {
  title: "관리실 로그인",
  robots: { index: false, follow: false },
};

/** 관리실 문 앞: 열쇠를 든 당직 바라몽이 지키는 사무실 문 */
export default function AdminLoginPage() {
  return (
    <main data-admin className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="relative overflow-hidden rounded-3xl bg-[var(--cabinet)] px-7 pb-8 pt-7 text-[var(--cabinet-ink)] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.7)]">
          <div className="flex items-center gap-4">
            <Image src="/images/rooms/login-character.webp" alt="" width={128} height={128} priority unoptimized className="size-20 shrink-0 object-contain drop-shadow-[0_8px_12px_rgb(0_0_0/0.45)]" />
            <div>
              <span className="ad-plate">관계자 외 출입 금지</span>
              <h1 className="mt-2 font-display text-3xl font-extrabold">관리실</h1>
            </div>
          </div>
          <p className="mt-5 text-sm leading-6 text-[var(--cabinet-sub)]">당직 바라몽이 문을 지키고 있어요. 관리자 비밀번호를 입력해 주세요.</p>
          <div className="[&_input]:border-[var(--cabinet-line)] [&_input]:bg-white/5 [&_input]:text-[var(--cabinet-ink)] [&_button]:bg-[var(--paper)] [&_button]:text-[var(--paper-ink)]">
            <LoginForm />
          </div>
        </div>
      </div>
    </main>
  );
}
