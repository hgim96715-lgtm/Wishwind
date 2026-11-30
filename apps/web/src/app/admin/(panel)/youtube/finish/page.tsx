import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AdminApiError, adminSend } from '@/lib/admin/session';

async function finishConnection() {
  'use server';
  const jar = await cookies();
  const code = jar.get('youtube_oauth_code')?.value;
  jar.delete({ name: 'youtube_oauth_code', path: '/admin/youtube' });
  if (!code) redirect('/admin/youtube?connection=cancelled');
  let failed = false;
  try { await adminSend('/youtube/connect', 'POST', { code }); }
  catch (error) { if (error instanceof AdminApiError) failed = true; else throw error; }
  redirect(`/admin/youtube?connection=${failed ? 'failed' : 'success'}`);
}

export default function FinishYoutubeConnection() {
  return <div className="space-y-4"><h1 className="text-2xl font-semibold">유튜브 연결 마무리</h1><p>구글 권한 확인을 마쳤음. 관리실에서 연결을 완료함.</p><form action={finishConnection}><button className="rounded-full bg-jade-deep px-4 py-2 font-semibold text-white">연결 완료</button></form></div>;
}
