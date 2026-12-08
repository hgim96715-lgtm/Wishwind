import type { Metadata } from "next";
import Link from "@/i18n/Link";
import { Suspense } from "react";
import { API_URL } from "@/lib/cases/api";
import { HomeLogo } from "@/components/common/HomeLogo";
import { MobileSiteHeader } from "@/components/home/MobileSiteHeader";
import { getT } from "@/i18n/server";
import { pageMeta } from "@/i18n/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getT();
  return locale === "en"
    ? pageMeta(locale, "/privacy", { title: "Privacy policy", description: "What information Wishwind handles and how." })
    : pageMeta(locale, "/privacy", { title: "개인정보 처리방침", description: "Wishwind가 어떤 정보를 어떻게 다루는지 안내합니다." });
}

export default async function PrivacyPage() {
  const { locale } = await getT();
  // 영어 화면은 번역본을 보여 주고, 내용이 다르면 한국어 원문이 우선한다고 밝힘 (관리실에서 고친 본문은 한국어로만 저장됨)
  if (locale === "en") return <EnglishPrivacyPolicy />;
  return <Suspense fallback={<PolicyShell title="개인정보 처리방침"><p className="mt-4 text-muted">개인정보 처리방침을 불러오는 중입니다.</p></PolicyShell>}><CurrentPrivacyPolicy /></Suspense>;
}

/** 방침 화면 공통 틀: 로그인 화면처럼 마스킹 테이프로 붙인 종이 카드. 소제목(h2)은 명조체 + 점선으로 구분 */
function PolicyShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-6 md:py-16">
      <MobileSiteHeader />
      <div className="hidden md:block"><HomeLogo /></div>
      <article className="relative mx-auto mt-9 max-w-2xl rotate-[-0.3deg] rounded-md border border-line bg-surface px-6 pb-10 pt-10 shadow-[0_12px_26px_-16px_rgb(0_0_0/0.5)] md:mt-12 md:px-10">
        <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-[-3deg] bg-[#e3cf8f]/80 shadow-sm" />
        <h1 className="font-display text-3xl font-extrabold tracking-tight">{title}</h1>
        <div className="mt-5 border-t border-dashed border-ink-faint/70 pt-1 leading-7 [&_h2]:mt-9 [&_h2]:border-t [&_h2]:border-dashed [&_h2]:border-ink-faint/60 [&_h2]:pt-6 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:text-foreground [&_li]:marker:text-jade-ink">
          {children}
        </div>
      </article>
    </main>
  );
}

async function CurrentPrivacyPolicy() {
  let response: Response;
  try { response = await fetch(`${API_URL}/privacy-policy`, { cache: "no-store" }); }
  catch { return <PrivacyUnavailable />; }
  if (response.status === 404) return <DefaultPrivacyPolicy />;
  if (!response.ok) return <PrivacyUnavailable />;
  const policy = await response.json() as { content: string | null };
  if (policy.content === null) return <DefaultPrivacyPolicy />;
  return <PolicyShell title="개인정보 처리방침"><div className="mt-6 break-words">{policy.content.replace(/\r\n?/g, "\n").replace(/https?:\/\/wishwind\.vercel\.app/g, "https://wishwind.org").replace(/네이버·구글(로 로그인|에서 가져오)/g, "네이버·구글·애플$1").trim().split(/\n{2,}/).map((paragraph, i) => /^\d+\. [^\n]+$/.test(paragraph.trim()) ? <h2 key={i} className="mt-8 text-lg font-semibold">{paragraph}</h2> : <p key={i} className="mt-3 whitespace-pre-wrap text-muted">{paragraph.split(/(https?:\/\/[^\s)]+)/g).map((part, j) => /^https?:\/\//.test(part) ? <a key={j} href={part} className="font-semibold text-jade-ink hover:text-foreground" target="_blank" rel="noopener noreferrer">{part}</a> : part)}</p>)}</div><section className="mt-8 text-muted"><h2 className="font-semibold text-foreground">방문 통계 안내</h2><p className="mt-2">방문 통계에는 IP 주소 원문을 저장하지 않으며, 접속 국가 추정값, 열람한 페이지와 언어 전환 횟수를 이용합니다. 방문 수는 날마다 바뀌는 해시값을 기준으로 추정합니다.</p></section></PolicyShell>;
}
function PrivacyUnavailable() {
  return <PolicyShell title="개인정보 처리방침"><p className="mt-4 text-muted">일시적으로 내용을 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.</p></PolicyShell>;
}

/** 저장된 수정 내용이 없을 때 기존 공개 내용을 유지함. */
function DefaultPrivacyPolicy() {
  return (
    <PolicyShell title="개인정보 처리방침">
      <p className="mt-4 text-muted">
        Wishwind는 사건과 실종 이야기를 함께 기억하기 위한 사이트입니다. 필요한 정보만 최소한으로 받고, 아래와 같이 다룹니다.
      </p>

      <h2 className="mt-10 text-lg font-semibold">1. 받는 정보</h2>
      <ul className="mt-2 list-disc pl-5 text-muted">
        <li>로그인하지 않은 경우: 이름·연락처를 받지 않습니다. 브라우저를 구분하는 무작위 번호(익명 ID)만 쿠키에 저장합니다.</li>
        <li>
          네이버·구글·애플로 로그인한 경우: 각 서비스가 알려 주는 <strong>계정 고유 번호</strong>만 저장합니다. 이메일, 이름, 프로필 사진,
          전화번호는 요청하지도 저장하지도 않습니다. 사이트에서 쓰는 닉네임은 네이버·구글·애플에서 가져오지 않고, 직접 정한 것만
          저장합니다(정하지 않으면 &lsquo;바람 123&rsquo; 같은 무작위 이름).
        </li>
        <li>방문 통계: IP 주소 원문은 저장하지 않고, 날마다 바뀌는 해시값으로 방문 수를 셉니다. 접속 국가(추정), 열람한 페이지와 언어 전환 횟수도 통계에 이용합니다.</li>
      </ul>

      <h2 className="mt-8 text-lg font-semibold">2. 쓰는 곳</h2>
      <ul className="mt-2 list-disc pl-5 text-muted">
        <li>내가 남긴 수사 노트·질문·형량 의견·바람개비를 &lsquo;○○님의 기록&rsquo;에 모아 보여 주기</li>
        <li>1인 1표·도배 방지, 운영 정책을 어긴 글 작성 제한</li>
      </ul>

      <h2 className="mt-8 text-lg font-semibold">3. 보관과 삭제</h2>
      <ul className="mt-2 list-disc pl-5 text-muted">
        <li>계정 연결 정보는 탈퇴할 때 바로 지웁니다. 내 기록 페이지 아래의 &lsquo;탈퇴하기&rsquo;에서 할 수 있습니다.</li>
        <li>남긴 글은 탈퇴 후 익명 글로 남습니다. 글 삭제를 원하면 문의하기로 알려 주세요.</li>
        <li>로그인 유지 쿠키는 30일, 익명 ID 쿠키는 최대 400일 동안 브라우저에 남습니다.</li>
      </ul>

      <h2 className="mt-8 text-lg font-semibold">4. 다른 곳에 주는 정보</h2>
      <p className="mt-2 text-muted">받은 정보를 다른 회사나 기관에 팔거나 넘기지 않습니다. 광고에도 쓰지 않습니다.</p>

      <h2 className="mt-8 text-lg font-semibold">5. 관리실의 YouTube 채널 연결</h2>
      <p className="mt-2 text-muted">
        관리자가 직접 Google 계정으로 연결을 승인하면 YouTube Data API와 YouTube Analytics API를 통해
        위시윈드 채널과 영상 정보, 조회수·시청 시간·구독 및 시청자 집계 통계를 읽어 관리실의 성과 분석에 표시합니다.
        이 연결은 일반 이용자의 Google 로그인과 별개이며 영상의 수정이나 삭제 권한은 요청하지 않습니다.
      </p>
      <p className="mt-2 text-muted">
        자동 갱신을 위해 인증 갱신 토큰을 암호화하여 저장하고, 최근 수집한 통계 결과를 데이터베이스에 보관합니다.
        관리실의 연결 해제 기능을 사용하면 Google에 토큰 취소를 요청하고 저장된 토큰과 통계 결과를 삭제합니다.
        Google 계정의 <a href="https://myaccount.google.com/connections" className="font-semibold text-jade-ink hover:text-foreground" target="_blank" rel="noopener noreferrer">서드 파티 연결 관리</a>에서도
        권한을 철회할 수 있습니다. 권한을 철회하면 자동 수집이 중단되며 저장된 자료의 삭제는 관리실 연결 해제 또는 문의를 통해 요청할 수 있습니다.
      </p>
      <p className="mt-2 text-muted">
        Google 사용자 데이터 보호: 인증 갱신 토큰은 AES-256-GCM으로 암호화해 저장하며 암호화 키는 데이터베이스와 분리된 서버 환경변수에 둡니다. 모든 통신은 HTTPS(전송 구간 암호화)로 이루어지고, 연결·해제와 통계 조회는 관리자 로그인을 거친 관리자만 할 수 있습니다. 받는 정보는 채널·영상 정보와 집계 통계뿐이며 시청자 개인을 식별하는 정보는 받지 않습니다. 이 정보는 광고, 판매, 일반 AI·머신러닝 모델 학습에 사용하지 않고 관리실의 성과 분석 외의 목적으로 쓰지 않습니다.
      </p>
      <p className="mt-2 text-muted">
        Google API를 통해 받은 정보의 사용 및 다른 앱으로의 이전은 제한적 사용 요건을 포함한{" "}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" className="font-semibold text-jade-ink hover:text-foreground" target="_blank" rel="noopener noreferrer">Google API 서비스 사용자 데이터 정책</a>을 따릅니다.
      </p>

      <h2 className="mt-8 text-lg font-semibold">6. 문의</h2>
      <p className="mt-2 text-muted">
        개인정보에 대해 궁금한 점은{" "}
        <Link href="/contact" className="font-semibold text-jade-ink hover:text-foreground">
          문의하기
        </Link>
        로 남겨 주세요.
      </p>
    </PolicyShell>
  );
}

function EnglishPrivacyPolicy() {
  return (
    <PolicyShell title="Privacy policy">
      <p className="mt-4 rounded-md border border-dashed border-ink-faint/70 px-4 py-3 text-sm text-muted">
        This is an English translation for convenience. If anything differs, the{" "}
        <a href="/privacy" className="font-semibold text-jade-ink hover:text-foreground">Korean version</a> applies.
      </p>
      <p className="mt-4 text-muted">
        Wishwind is a site for remembering crime and missing-person cases together. We collect only the minimum we need and handle it as follows.
      </p>

      <h2 className="mt-10 text-lg font-semibold">1. What we collect</h2>
      <ul className="mt-2 list-disc pl-5 text-muted">
        <li>If you don&apos;t sign in: no name or contact details. We store only a random number that tells browsers apart (an anonymous ID) in a cookie.</li>
        <li>
          If you sign in with Naver, Google or Apple: we store only the <strong>unique account number</strong> the service provides. We never request or store your email, name, profile
          photo or phone number. Your nickname on the site isn&apos;t taken from Naver, Google or Apple; we store only the one you choose (or a random name like &lsquo;Wind 123&rsquo;).
        </li>
        <li>Visit statistics: we don&apos;t store raw IP addresses; visits are counted with a hash that changes every day. Estimated country, pages viewed and language switches are also used for statistics.</li>
      </ul>

      <h2 className="mt-8 text-lg font-semibold">2. How we use it</h2>
      <ul className="mt-2 list-disc pl-5 text-muted">
        <li>Showing your case notes, questions, sentence views and pinwheels together on your records page</li>
        <li>One vote per person, spam prevention, and limiting posting by people who break our policies</li>
      </ul>

      <h2 className="mt-8 text-lg font-semibold">3. Retention and deletion</h2>
      <ul className="mt-2 list-disc pl-5 text-muted">
        <li>Account link information is deleted as soon as you delete your account, which you can do at the bottom of your records page.</li>
        <li>Your posts remain as anonymous posts after you delete your account. To have posts removed, contact us.</li>
        <li>The sign-in cookie lasts 30 days and the anonymous ID cookie up to 400 days in your browser.</li>
      </ul>

      <h2 className="mt-8 text-lg font-semibold">4. Sharing</h2>
      <p className="mt-2 text-muted">We don&apos;t sell or hand over your information to other companies or organizations, and we don&apos;t use it for advertising.</p>

      <h2 className="mt-8 text-lg font-semibold">5. YouTube channel connection in the admin room</h2>
      <p className="mt-2 text-muted">
        When the administrator approves a connection with their own Google account, we use the YouTube Data API and YouTube Analytics API to read Wishwind&apos;s channel and video
        information and aggregate statistics (views, watch time, subscribers and audience) for performance analysis in the admin room. This is separate from users&apos; Google
        sign-in, and we don&apos;t request permission to edit or delete videos.
      </p>
      <p className="mt-2 text-muted">
        For automatic updates we store the refresh token encrypted and keep recent statistics in our database. Disconnecting in the admin room asks Google to revoke the token and
        deletes the stored token and statistics. Access can also be revoked in your Google account&apos;s{" "}
        <a href="https://myaccount.google.com/connections" className="font-semibold text-jade-ink hover:text-foreground" target="_blank" rel="noopener noreferrer">third-party connections</a>.
        Revoking stops automatic collection; deletion of stored data can be requested by disconnecting in the admin room or by contacting us.
      </p>
      <p className="mt-2 text-muted">
        Protection of Google user data: the refresh token is stored encrypted with AES-256-GCM, and the encryption key is kept in a server environment variable separate from the database. All traffic uses HTTPS (encryption in transit), and connecting, disconnecting and viewing statistics are available only to the administrator after signing in. We receive only channel and video information and aggregate statistics, never information that identifies individual viewers. This data is not used for advertising, sold, or used to train general AI or machine-learning models, and is used only for performance analysis in the admin room.
      </p>
      <p className="mt-2 text-muted">
        Use and transfer of information received from Google APIs follows the{" "}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" className="font-semibold text-jade-ink hover:text-foreground" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a>, including the Limited Use requirements.
      </p>

      <h2 className="mt-8 text-lg font-semibold">6. Contact</h2>
      <p className="mt-2 text-muted">
        For privacy questions, please{" "}
        <Link href="/contact" className="font-semibold text-jade-ink hover:text-foreground">
          contact us
        </Link>
        .
      </p>
    </PolicyShell>
  );
}
