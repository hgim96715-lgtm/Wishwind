'use server';
import { refresh } from 'next/cache';
import { adminSend } from '@/lib/admin/session';
export async function syncYoutube() {
  try { await adminSend('/youtube/sync', 'POST'); refresh(); return { ok: '유튜브 성과를 새로 불러왔습니다.' }; }
  catch { return { error: '성과를 불러오지 못했습니다. 연결 상태를 확인해 주세요.' }; }
}
export async function disconnectYoutube() {
  try { await adminSend('/youtube/connection', 'DELETE'); refresh(); return { ok: '유튜브 연결을 해제했습니다.' }; }
  catch { return { error: '연결을 해제하지 못했습니다. 잠시 후 다시 시도해 주세요.' }; }
}
