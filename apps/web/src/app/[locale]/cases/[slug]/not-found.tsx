import Link from "@/i18n/Link";
import { getT } from "@/i18n/server";

export default async function CaseNotFound() {
  const { locale } = await getT();
  const en = locale === "en";
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-24 text-center">
      <p className="font-mono text-sm text-subtle">404</p>
      <h1 className="mt-2 text-2xl font-bold">{en ? "We couldn't find this case file" : "이 사건 파일은 찾을 수 없습니다"}</h1>
      <Link href="/cases" className="mt-6 inline-block font-semibold text-brand-fg">
        {en ? "Back to the Case Archive" : "사건 기록실로 돌아가기"}
      </Link>
    </main>
  );
}
