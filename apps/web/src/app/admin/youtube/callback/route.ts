import { timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const jar = await cookies();
  const saved = jar.get('youtube_oauth_state')?.value;
  jar.delete({ name: 'youtube_oauth_state', path: '/admin/youtube' });
  const valid = state && saved && /^[a-f0-9]{64}$/.test(state) && /^[a-f0-9]{64}$/.test(saved) && timingSafeEqual(Buffer.from(state), Buffer.from(saved));
  if (!valid || !code || code.length > 4096) return NextResponse.redirect(new URL('/admin/youtube?connection=cancelled', url));
  jar.set('youtube_oauth_code', code, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/admin/youtube', maxAge: 300 });
  return NextResponse.redirect(new URL('/admin/youtube/finish', url));
}
