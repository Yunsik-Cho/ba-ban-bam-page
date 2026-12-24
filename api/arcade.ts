import { createSupabaseContext } from '@supabase/server';
import { requireUser } from './_auth.js';
import { galleryClient } from './_galleryStorage.js';

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const db = galleryClient();
    const [dodge, reaction] = await Promise.all([
      db.from('dodge_game_records').select('user_id,player_name,survival_ms')
        .eq('rules_version', 2).order('survival_ms', { ascending: false }).order('recorded_at').limit(16),
      db.from('reaction_records').select('user_id,player_name,average_ms')
        .eq('round_count', 3).order('average_ms').order('recorded_at').limit(16),
    ]);
    if (dodge.error || reaction.error) throw dodge.error || reaction.error;
    const own = await db.from('reaction_records').select('average_ms,rounds')
      .eq('user_id', auth.userId!).eq('round_count', 3).maybeSingle();
    if (own.error) throw own.error;
    return Response.json({
      dodge: (dodge.data || []).map(r => ({ id: r.user_id, name: r.player_name, score: r.survival_ms })),
      reaction: (reaction.data || []).map(r => ({ id: r.user_id, name: r.player_name, score: r.average_ms })),
      myReaction: own.data ? { average: own.data.average_ms, rounds: own.data.rounds } : null,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return Response.json({ error: '명예의 전당을 불러오지 못했습니다.' }, { status: 500 }); }
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const { rounds } = await request.json();
    if (!Array.isArray(rounds) || rounds.length !== 3 ||
      rounds.some(ms => !Number.isInteger(ms) || ms < 80 || ms > 5000)) {
      return Response.json({ error: '반응속도 기록을 확인해 주세요.' }, { status: 400 });
    }
    const { data: session } = await createSupabaseContext(request, { auth: 'user' });
    const { data: profile, error: profileError } = await session!.supabase.from('profiles')
      .select('display_name').eq('id', auth.userId!).single();
    if (profileError || !profile) throw profileError;
    const average = Math.round(rounds.reduce((a: number, b: number) => a + b, 0) / 3);
    const { error } = await galleryClient().rpc('save_reaction_record_3', {
      p_user: auth.userId, p_name: profile.display_name, p_ms: average, p_rounds: rounds,
    });
    if (error) throw error;
    return Response.json({ ok: true, average });
  } catch { return Response.json({ error: '반응속도 기록을 저장하지 못했습니다.' }, { status: 500 }); }
}
