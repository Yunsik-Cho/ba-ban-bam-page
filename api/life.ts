import { requireUser } from './_auth.js';
import { galleryClient } from './_galleryStorage.js';

const isStatRecord = (value: unknown): value is { cash: number; health: number; friends: number; nerve: number } => {
  if (!value || typeof value !== 'object') return false;
  const stats = value as Record<string, unknown>;
  return ['cash', 'health', 'friends', 'nerve'].every(key => Number.isInteger(stats[key]) && (stats[key] as number) >= 0 && (stats[key] as number) <= 10);
};

function databaseErrorMessage(error: unknown) {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  if (code === '42P01' || code === 'PGRST205') return 'life_scenario_runs 테이블이 없습니다. Supabase SQL Editor에서 supabase/life_scenario.sql을 실행해 주세요.';
  if (code === '42501') return '결과 테이블 권한이 없습니다. life_scenario.sql의 service_role 권한 설정을 적용해 주세요.';
  return '결과 기록을 저장하거나 불러오지 못했습니다. Supabase 서버 환경과 데이터베이스 상태를 확인해 주세요.';
}

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const { data, error } = await galleryClient().from('life_scenario_runs')
      .select('id,player_name,birth_year,area,ending,stats,choices,created_at')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return Response.json({ runs: data || [] }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[life GET]', error instanceof Error ? error.message : error);
    return Response.json({ error: databaseErrorMessage(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const body = await request.json();
    if (![1996, 1997].includes(body.birthYear) || !['양천구', '구로구', '강서구'].includes(body.area) ||
      typeof body.ending !== 'string' || !body.ending.trim() || body.ending.length > 80 ||
      !isStatRecord(body.stats) || !Array.isArray(body.choices) || body.choices.length !== 8 ||
      body.choices.some((choice: unknown) => typeof choice !== 'string' || choice.length > 120)) {
      return Response.json({ error: '게임 결과를 확인해 주세요.' }, { status: 400 });
    }
    const db = galleryClient();
    const { data: profile, error: profileError } = await db.from('profiles')
      .select('display_name').eq('id', auth.userId).maybeSingle();
    if (profileError || !profile) throw profileError || new Error('회원 프로필이 없습니다.');
    const { data, error } = await db.from('life_scenario_runs').insert({
      user_id: auth.userId,
      player_name: profile.display_name,
      birth_year: body.birthYear,
      area: body.area,
      ending: body.ending.trim(),
      stats: body.stats,
      choices: body.choices,
    }).select('id,player_name,birth_year,area,ending,stats,choices,created_at').single();
    if (error) throw error;
    return Response.json({ run: data });
  } catch (error) {
    console.error('[life POST]', error instanceof Error ? error.message : error);
    return Response.json({ error: databaseErrorMessage(error) }, { status: 500 });
  }
}
