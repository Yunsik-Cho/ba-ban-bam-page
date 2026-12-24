import { createSupabaseContext } from '@supabase/server';
import { requireUser } from './_auth.js';
import { galleryClient } from './_galleryStorage.js';
import type { DodgeRecord, Keyframe } from '../lib/dodge.js';
import { MAX_MS } from '../lib/dodge.js';

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const db = galleryClient();
    const { data, error } = await db.from('dodge_game_records').select('*')
      .eq('rules_version', 2).order('survival_ms', { ascending: false }).order('recorded_at').limit(16);
    if (error) throw error;
    const records: DodgeRecord[] = (data || []).map(row => ({
      userId: row.user_id, name: row.player_name, survivalMs: row.survival_ms, seed: Number(row.seed), keyframes: row.keyframes,
      rulesVersion: row.rules_version || 1,
    }));
    return Response.json({ records }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return Response.json({ error: '순위표를 불러오지 못했습니다.' }, { status: 500 }); }
}
export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const body = await request.json();
    const { survivalMs, seed, keyframes, rulesVersion = 2 } = body;
    if (!Number.isInteger(survivalMs) || survivalMs < 0 || survivalMs > MAX_MS ||
      !Number.isInteger(seed) || seed < 0 || seed > 4294967295 || rulesVersion !== 2 ||
      !Array.isArray(keyframes) || keyframes.length < 1 || keyframes.length > 6003) {
      return Response.json({ error: '게임 기록을 확인해 주세요.' }, { status: 400 });
    }
    let last = -1;
    for (const frame of keyframes as Keyframe[]) {
      if (!Array.isArray(frame) || frame.length !== 3 || !frame.every(Number.isInteger) ||
        frame[0] < last || frame[0] < 0 || frame[0] > survivalMs ||
        frame[1] < 0 || frame[1] > 1000 || frame[2] < 0 || frame[2] > 1000) {
        return Response.json({ error: '리플레이 기록을 확인해 주세요.' }, { status: 400 });
      }
      last = frame[0];
    }
    const { data: session } = await createSupabaseContext(request, { auth: 'user' });
    const { data: profile, error: profileError } = await session!.supabase.from('profiles')
      .select('display_name').eq('id', auth.userId!).single();
    if (profileError || !profile) throw profileError;
    const { error } = await galleryClient().rpc('save_dodge_game_record_v2', {
      p_user: auth.userId, p_name: profile.display_name,
      p_ms: survivalMs, p_seed: seed, p_keys: keyframes, p_version: rulesVersion,
    });
    if (error) throw error;
    return Response.json({ ok: true });
  } catch { return Response.json({ error: '게임 기록을 저장하지 못했습니다.' }, { status: 500 }); }
}
