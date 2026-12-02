
import { LinkArrow } from "@/components/common/LinkArrow";

import type { Metadata } from 'next';
import { Suspense } from 'react';
import { syncYoutube, disconnectYoutube } from './actions';
import { ActionForm, Button } from '@/components/admin/ActionForm';
import { AnalysisNav } from '@/components/admin/AnalysisNav';
import { Card, ErrorBox, PageTitle, Skeleton } from '@/components/admin/ui';
import { AdminApiError, adminGet } from '@/lib/admin/session';

export const metadata: Metadata = { title: '유튜브 성과' };
type Row = Record<string, string | number>;
type Snapshot = { countries: Row[] | null; demographics: Row[] | null; channel: { title: string; subscribers: string | null }; period: { startDate: string; endDate: string }; totals: Row | null; byType: Row[]; byVideo: Row[]; videos: { id: string; snippet?: { title?: string; publishedAt?: string }; statistics?: { viewCount?: string; likeCount?: string; commentCount?: string } }[] };
type Status = { configured: boolean; connected: boolean; snapshot: Snapshot | null; syncedAt: string | null; lastError: string | null; running: boolean };
const number = (value: string | number | null | undefined) => value == null ? '제공되지 않음' : Number(value).toLocaleString('ko-KR', { maximumFractionDigits: 1 });
const metric = (value: string | number | null | undefined, unit: string) => value == null ? '제공되지 않음' : `${number(value)}${unit}`;
const kind = (type: string | number | undefined) => type === 'SHORTS' ? '쇼츠' : type === 'VIDEO_ON_DEMAND' ? '일반 동영상' : type === 'LIVE_STREAM' ? '라이브' : '유형 확인 불가';

export default function YoutubePage() {
  return <><PageTitle title="유튜브 성과" description="유튜브 동영상과 쇼츠의 성과를 자동으로 살펴봅니다." /><AnalysisNav current="youtube" /><Suspense fallback={<Skeleton />}><Dashboard /></Suspense></>;
}
async function Dashboard() {
  let data: Status;
  try { data = await adminGet<Status>('/youtube'); }
  catch (error) { if (error instanceof AdminApiError) return <ErrorBox message={error.message} />; throw error; }
  const snap = data.snapshot;
  return <div className="space-y-6">
    <Card>
      <h2 className="font-semibold">유튜브 채널 연결</h2>
      <p className="mt-2 text-sm text-muted">{!data.configured ? '구글 클라우드 인증 설정이 필요합니다.' : !data.connected ? '위시윈드 유튜브 채널을 연결해 주세요.' : '채널이 연결되어 있습니다. 성과는 6시간마다 자동으로 갱신됩니다.'}</p>
      {data.configured && <a href="/admin/youtube/connect" className="mt-3 inline-flex rounded-full bg-jade-deep px-4 py-2 text-sm font-semibold text-white">{data.connected ? '계정 다시 연결' : 'Google 계정으로 연결'}</a>}
      {data.connected && <div className="mt-3 flex flex-wrap gap-2"><ActionForm action={syncYoutube}><Button>지금 수집</Button></ActionForm><ActionForm action={disconnectYoutube} confirmMessage="유튜브 연결과 수집한 성과 데이터를 삭제할까요?"><Button>연결 해제</Button></ActionForm></div>}
      {data.syncedAt && <p className="mt-3 text-xs text-muted">최근 수집: {new Date(data.syncedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}</p>}
      {data.lastError && <p role="alert" className="mt-2 text-sm text-clay-ink">{data.lastError}</p>}
    </Card>
    {!snap ? <Card><p className="text-sm text-muted">{data.connected ? '아직 수집된 데이터가 없습니다. 잠시 후 다시 확인해 주세요.' : '연결이 완료되면 영상과 쇼츠 성과가 표시됩니다.'}</p></Card> : <>
      <Card>
        <h2 className="font-semibold">최근 30일 채널 성과</h2>
        <p className="mt-1 text-xs text-muted">{snap.period.startDate} ~ {snap.period.endDate} · 유튜브 분석 수치는 처리 지연으로 최근 날짜가 빠질 수 있습니다.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[["조회수", snap.totals?.views, '회'], ["시청 시간", snap.totals?.estimatedMinutesWatched, '분'], ["늘어난 구독", snap.totals?.subscribersGained, '명'], ["구독 취소", snap.totals?.subscribersLost, '명']].map(([label, value, unit]) => <div key={String(label)} className="rounded-xl border border-line bg-background/40 p-4"><p className="text-sm font-semibold text-muted">{label}</p><p className="mt-2 text-3xl font-bold tabular-nums">{number(value)}{value == null ? '' : unit}</p></div>)}
        </div>
        <p className="mt-3 text-xs text-muted">현재 구독자: {number(snap.channel.subscribers)}{snap.channel.subscribers == null ? '' : '명'} · 공개 채널 수치</p>
      </Card>
      <Card><h2 className="font-semibold">쇼츠와 일반 영상</h2><p className="mt-1 text-xs text-muted">조회가 발생한 콘텐츠 유형 기준 · 최근 30일</p><ul className="mt-3 space-y-2">{snap.byType.length ? snap.byType.map((row) => <li key={String(row.creatorContentType)} className="flex justify-between gap-3 border-b border-line py-2 text-sm"><span>{kind(row.creatorContentType)}</span><span>{number(row.views)}회 · {number(row.estimatedMinutesWatched)}분</span></li>) : <li className="text-sm text-muted">아직 제공된 분석 데이터가 없습니다.</li>}</ul></Card>
      <Card><h2 className="font-semibold">시청자 국가·연령·성별</h2><p className="mt-1 text-xs text-muted">최근 30일 · YouTube가 데이터를 제공하지 않으면 결과를 표시하지 않습니다. 표본이 적으면 일부 항목이 제외될 수 있습니다.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2"><div><h3 className="text-sm font-semibold">국가별 조회</h3>{snap.countries?.length ? <ul className="mt-2 space-y-1 text-sm">{snap.countries.map((r) => <li key={String(r.country)}>{r.country} · {metric(r.views, '회')}</li>)}</ul> : <p className="mt-2 text-sm text-muted">제공된 데이터가 없습니다.</p>}</div>
        <div><h3 className="text-sm font-semibold">연령·성별 비율</h3>{snap.demographics?.length ? <ul className="mt-2 space-y-1 text-sm">{snap.demographics.map((r) => <li key={`${r.ageGroup}-${r.gender}`}>{r.ageGroup} · {r.gender === 'male' ? '남성' : r.gender === 'female' ? '여성' : '사용자 지정'} · {metric(r.viewerPercentage, '%')}</li>)}</ul> : <p className="mt-2 text-sm text-muted">제공된 데이터가 없습니다.</p>}</div></div></Card>
      <Card><h2 className="font-semibold">영상별 성과</h2><p className="mt-1 text-xs text-muted">최근 영상 최대 50개 · 누적 조회수와 최근 30일 분석은 기준이 다릅니다. 평균 시청률은 영상별 제공값입니다.</p><ul className="mt-3 space-y-3">{snap.videos.map((video) => { const report = snap.byVideo.find((r) => r.video === video.id); return <li key={video.id} className="rounded-lg border border-line p-4"><a className="font-semibold text-jade-ink" href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`} target="_blank" rel="noreferrer noopener">{video.snippet?.title ?? '제목 없음'} <LinkArrow direction="external" /></a><p className="mt-1 text-xs text-muted">{kind(report?.creatorContentType)} · 누적 조회 {metric(video.statistics?.viewCount, '회')} · 좋아요 {metric(video.statistics?.likeCount, '개')} · 댓글 {metric(video.statistics?.commentCount, '개')}</p><p className="mt-2 text-sm text-muted">최근 30일 조회 {metric(report?.views, '회')} · 평균 시청 {metric(report?.averageViewDuration, '초')} · 평균 시청률 {metric(report?.averageViewPercentage, '%')}</p></li>; })}</ul></Card>
    </>}
  </div>;
}
