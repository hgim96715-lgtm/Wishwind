
import { LinkArrow } from "@/components/common/LinkArrow";
import type { Metadata } from "next";
import Link from "next/link";

import { connection } from "next/server";
import { Suspense } from "react";
import { GrowthWorkspace } from "@/components/admin/GrowthWorkspace";
import { AnalysisNav } from "@/components/admin/AnalysisNav";
import { TrendChart } from "@/components/admin/TrendChart";
import { Card, ErrorBox, PageTitle, Skeleton } from "@/components/admin/ui";
import { AdminApiError, adminGet } from "@/lib/admin/session";
import type { InstagramPosts } from "@/lib/admin/types";

export const metadata: Metadata = { title: "성장 계획" };

function nowInKst() { return Date.now() + 9 * 3_600_000; }

export default function GrowthPage() {
  return (
    <>
      <PageTitle title="성장 계획" description="위시윈드의 목적과 채널 목표, 실험 결과를 한곳에서 살펴봅니다." />
      <AnalysisNav current="growth" />
      <div className="space-y-6">
        <Suspense fallback={<Skeleton />}><WorkspaceWithMetrics /></Suspense>
        <Suspense fallback={<Skeleton />}><ChannelSummary /></Suspense>
        <Suspense fallback={<Skeleton />}><ChannelCharts /></Suspense>
        <Suspense fallback={<Skeleton />}><ReelStatus /></Suspense>

        <Card className="border-jade-ink/30 bg-jade/5">
          <p className="text-xs font-bold text-jade-ink">위시윈드의 운영 목표</p>
          <h2 className="mt-2 text-xl font-bold">매일 릴스 1개</h2>
          <p className="mt-2 text-sm leading-7 text-muted">매일 사건 한 편을 기록하고, 사실관계와 출처를 확인한 뒤 게시합니다. 한눈에 보기에서 오늘 기록을 확인할 수 있습니다.</p>
        </Card>

        <section>
          <h2 className="text-lg font-semibold">다음에 확인할 흐름</h2>
          <p className="mt-1 text-sm text-muted">숫자 하나보다 콘텐츠를 본 뒤 어떤 행동으로 이어지는지 확인합니다.</p>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <Step number="01" title="릴스에서 관심" text="조회·건너뛰기·시청 시간을 비교하고, 비슷한 시점에 측정한 게시물끼리 첫 문장과 주제를 살펴봅니다." href="/admin/instagram/reels" link="릴스 분석 보기" />
            <Step number="02" title="유튜브에서 발견" text="쇼츠와 일반 영상은 따로 비교하고, 유튜브 성과의 수집 시각과 제공 여부를 확인합니다." href="/admin/youtube" link="유튜브 성과 보기" />
            <Step number="03" title="사이트에서 기록" text="인스타 유입과 처음 방문한 페이지를 확인합니다. 일부 방문은 직접 유입으로 잡힐 수 있습니다." href="/admin/analytics" link="방문자 분석 보기" />
            <Step number="04" title="참여와 신뢰" text="저장·공유, 사이트 내 참여와 문의가 꾸준히 쌓이는지 확인합니다. 누락된 수치를 0으로 단정하지 않습니다." href="/admin/instagram" link="인스타 성과 보기" />
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold">후원과 협업의 현실적인 준비</h2>
          <p className="mt-1 text-sm text-muted">현재 기록만으로 예상 수익이나 후원자 수를 계산할 수 없습니다. 아래는 진행 순서에 대한 제안입니다.</p>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <Card>
              <p className="text-xs font-semibold text-jade-ink">자율 후원</p>
              <h3 className="mt-2 font-semibold">운영비와 사용 계획부터 정리</h3>
              <p className="mt-2 text-sm leading-6 text-muted">사이트 운영 목적, 실제 비용과 사용 내역을 먼저 정리합니다. 후원 창구는 방문자에게 취지와 사용처를 충분히 설명할 준비가 되었을 때 검토합니다.</p>
              <p className="mt-2 text-xs leading-5 text-muted">사용할 서비스의 수수료·정산 방식과 상황에 적용되는 세무·모금 요건은 개설 전에 확인합니다.</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-jade-ink">공익 협업</p>
              <h3 className="mt-2 font-semibold">실종 관련 기관·경찰과 신뢰 쌓기</h3>
              <p className="mt-2 text-sm leading-6 text-muted">활동 목적, 출처 확인 방식, 피해자와 가족을 존중하는 기준, 최근 콘텐츠 성과를 한 장에 정리합니다. 실종 예방 정보나 정확한 안내를 함께 알리는 형태부터 제안할 수 있습니다.</p>
              <p className="mt-2 text-xs leading-5 text-muted">기관별 절차와 협업 가능 여부는 다르며, 아직 협약이나 수익이 확정된 것은 아닙니다.</p>
            </Card>
          </div>
          <Card className="mt-3">
            <h3 className="font-semibold">인스타그램 자체 수익 기능</h3>
            <p className="mt-2 text-sm leading-6 text-muted">기능과 자격은 계정 상태에 따라 달라집니다. 인스타그램의 프로페셔널 대시보드와 계정 상태에서 현재 이용 가능 여부를 확인합니다.</p>
            <a href="https://www.facebook.com/business/learn/lessons/understand-monetization-eligibility-status" target="_blank" rel="noreferrer noopener" className="mt-2 inline-block text-xs font-semibold text-jade-ink underline">Meta 수익 자격 안내 <LinkArrow direction="external" /></a>
          </Card>
        </section>
      </div>
    </>
  );
}


async function WorkspaceWithMetrics() {
  const [posts, sync, youtube, site] = await Promise.allSettled([
    adminGet<InstagramPosts>("/instagram/posts"),
    adminGet<{ account: { followers: number; syncedAt: string } | null }>("/instagram/sync"),
    adminGet<{ syncedAt: string | null; snapshot: { channel: { subscribers: string | null }; totals: { views?: number | string } | null; period: { startDate: string; endDate: string } } | null }>("/youtube"),
    adminGet<{ totals: { views: number; visitorDays: number } }>("/analytics?days=7"),
  ]);
  const reelViews = posts.status === "fulfilled" ? posts.value.items.filter((item) => item.kind === "REEL" && item.views !== null).map((item) => item.views as number) : [];
  const yt = youtube.status === "fulfilled" ? youtube.value : null;
  const parsed = (value: string | number | null | undefined) => value == null || !Number.isFinite(Number(value)) ? null : Number(value);
  return <GrowthWorkspace metrics={{ reelViews: reelViews.length ? Math.max(...reelViews) : null, followers: sync.status === "fulfilled" ? sync.value.account?.followers ?? null : null, subscribers: parsed(yt?.snapshot?.channel.subscribers), views30: parsed(yt?.snapshot?.totals?.views), visitors7: site.status === "fulfilled" ? site.value.totals.visitorDays : null, views7: site.status === "fulfilled" ? site.value.totals.views : null }} />;
}

function Step({ number, title, text, href, link }: { number: string; title: string; text: string; href: string; link: string }) {
  return <Card><p className="text-xs font-semibold text-jade-ink">{number}</p><h3 className="mt-2 font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{text}</p><Link href={href} className="mt-3 inline-block text-xs font-semibold text-jade-ink underline">{link} <LinkArrow /></Link></Card>;
}

async function ReelStatus() {
  await connection();
  let data: InstagramPosts;
  try { data = await adminGet<InstagramPosts>("/instagram/posts"); }
  catch (error) { if (error instanceof AdminApiError) return <ErrorBox message={error.message} />; throw error; }
  const now = nowInKst();
  const day = (offset: number) => new Date(now - offset * 86_400_000).toISOString().slice(0, 10);
  const reels = data.items.filter((p) => p.kind === "REEL" && p.postedOn <= day(0));
  const last14 = Array.from({ length: 14 }, (_, i) => day(13 - i));
  const reelDays = new Set(reels.map((p) => p.postedOn));
  const done14 = last14.filter((d) => reelDays.has(d)).length;
  const reach = reels.reduce((n, p) => n + p.reach, 0);
  const saves = reels.reduce((n, p) => n + p.saves, 0);
  return (
    <section>
      <h2 className="text-lg font-semibold">현재 기록</h2>
      <p className="mt-1 text-xs leading-5 text-muted">관리실에 저장된 게시물 기준 · 게시일별 누적 수치 · 미수집 값은 확인 필요</p>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="기록된 릴스" value={`${reels.length}개`} hint="오늘까지의 게시물" />
        <Stat label="최근 14일 게시" value={`${done14}일`} hint="릴스를 기록한 날짜" />
        <Stat label="도달 합계" value={`${reach.toLocaleString("ko-KR")}명`} hint="게시물 간 인원 중복 가능" />
        <Stat label="기록된 저장" value={`${saves.toLocaleString("ko-KR")}건`} hint="미수집 값은 0일 수 있음" />
      </div>
      <div className="mt-4 rounded-xl border border-line bg-surface p-4">
        <p className="text-xs text-muted">최근 14일 게시 기록 · 채워진 칸은 릴스 기록이 있는 날</p>
        <div className="mt-3 flex gap-1" aria-label="최근 14일 릴스 업로드 기록">
          {last14.map((d) => <span key={d} title={`${d} ${reelDays.has(d) ? "기록 있음" : "기록 없음"}`} className={`h-3 flex-1 rounded-full ${reelDays.has(d) ? "bg-jade-deep" : "bg-line"}`} />)}
        </div>
        <p className="mt-2 flex justify-between text-xs text-muted"><span>{last14[0]}</span><span>{last14.at(-1)}</span></p>
      </div>
    </section>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return <Card><p className="text-xs text-muted">{label}</p><p className="mt-1 text-xl font-semibold tabular-nums">{value}</p><p className="mt-1 text-xs leading-5 text-muted">{hint}</p></Card>;
}

async function ChannelSummary() {
  await connection();
  type YoutubeStatus = { syncedAt: string | null; snapshot: { channel: { subscribers: string | null }; period: { startDate: string; endDate: string }; totals: { views?: number | string } | null } | null };
  const [ig, yt, site] = await Promise.allSettled([
    adminGet<InstagramPosts>("/instagram/posts"),
    adminGet<YoutubeStatus>("/youtube"),
    adminGet<{ totals: { views: number } }>("/analytics?days=7"),
  ]);
  const reels = ig.status === "fulfilled" ? ig.value.items.filter(p => p.kind === "REEL") : null;
  const youtube = yt.status === "fulfilled" ? yt.value : null;
  return <section><h2 className="text-lg font-semibold">채널 현황</h2><p className="mt-1 text-xs leading-5 text-muted">각 지표의 기간과 수집 시각이 다르므로 합산하거나 직접 비교하지 않습니다.</p>
    <div className="mt-3 grid gap-3 md:grid-cols-3">
      <Card><h3 className="font-semibold">인스타그램</h3><p className="mt-2 text-sm text-muted">{reels ? `기록된 릴스 ${reels.length}개` : "데이터 확인 필요"}</p><Link href="/admin/instagram/reels" className="mt-3 inline-block text-xs font-semibold text-jade-ink underline">릴스 성과 <LinkArrow /></Link></Card>
      <Card><h3 className="font-semibold">유튜브</h3><p className="mt-2 text-sm text-muted">{youtube?.snapshot?.channel.subscribers == null ? "구독자 수 확인 필요" : `현재 구독자 ${Number(youtube.snapshot.channel.subscribers).toLocaleString("ko-KR")}명`}</p><p className="mt-1 text-xs text-subtle">{youtube?.syncedAt ? `수집 ${new Date(youtube.syncedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}` : "수집 시각 없음"}</p><Link href="/admin/youtube" className="mt-3 inline-block text-xs font-semibold text-jade-ink underline">유튜브 성과 <LinkArrow /></Link></Card>
      <Card><h3 className="font-semibold">홈페이지</h3><p className="mt-2 text-sm text-muted">{site.status === "fulfilled" ? `최근 7일 페이지 조회 ${site.value.totals.views.toLocaleString("ko-KR")}회` : "데이터 확인 필요"}</p><Link href="/admin/analytics" className="mt-3 inline-block text-xs font-semibold text-jade-ink underline">방문자 분석 <LinkArrow /></Link></Card>
    </div>
  </section>;
}

async function ChannelCharts() {
  const [ig, yt, site] = await Promise.allSettled([
    adminGet<{ history: { day: string; followers: number }[] }>("/instagram/sync"),
    adminGet<{ snapshot: { daily?: { day: string; views: number }[] | null } | null }>("/youtube"),
    adminGet<{ daily: { day: string; visitors: number }[] }>("/analytics?days=30"),
  ]);
  const instagram = ig.status === "fulfilled" && Array.isArray(ig.value.history) ? ig.value.history.map(x => ({ day: x.day, value: x.followers })) : [];
  const youtube = yt.status === "fulfilled" && Array.isArray(yt.value.snapshot?.daily) ? yt.value.snapshot.daily.filter(x => typeof x.day === "string" && typeof x.views === "number").map(x => ({ day: x.day, value: x.views })) : [];
  const visitors = site.status === "fulfilled" ? site.value.daily.map(x => ({ day: x.day, value: x.visitors })) : [];
  return <section><h2 className="text-lg font-semibold">채널 흐름</h2><p className="mt-1 text-xs text-muted">최근 30일 · 지표와 집계 시점이 달라 채널끼리 직접 비교하지 않습니다.</p><div className="mt-3 grid gap-3 xl:grid-cols-3">
    <TrendChart title="인스타그램 팔로워" unit="명" description="매일 마지막 수집 시점의 전체 팔로워" points={instagram} empty="수집 기록이 쌓이면 추이를 볼 수 있습니다." />
    <TrendChart title="유튜브 조회" unit="회" description="유튜브가 제공한 일별 조회수 · 반영 지연 가능" points={youtube} empty="유튜브 성과를 다시 수집하면 확인할 수 있습니다." />
    <TrendChart title="사이트 방문자" unit="명" description="한국 시간 기준 일별 방문자 추정치" points={visitors} empty="방문 데이터를 불러오지 못했습니다." />
  </div></section>;
}
