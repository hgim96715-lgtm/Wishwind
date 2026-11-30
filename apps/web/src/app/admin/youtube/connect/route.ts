import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AdminApiError, adminGet } from '@/lib/admin/session';

export async function GET(request: Request) {
  const state = randomBytes(32).toString('hex');
  try {
    const { url } = await adminGet<{ url: string }>(`/youtube/auth-url?state=${state}`);
    (await cookies()).set('youtube_oauth_state', state, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/admin/youtube', maxAge: 600 });
    return NextResponse.redirect(url);
  } catch (error) {
    if (error instanceof AdminApiError) return NextResponse.redirect(new URL('/admin/youtube?connection=configuration', request.url));
    throw error;
  }
}
