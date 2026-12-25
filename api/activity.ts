import { requireUser } from './_auth.js';
import { galleryClient } from './_galleryStorage.js';

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const { session } = await request.json();
    if (typeof session !== 'string' || !/^[0-9a-f-]{36}$/i.test(session)) {
      return Response.json({ error: '접속 기록을 확인해 주세요.' }, { status: 400 });
    }
    const { error } = await galleryClient().from('member_activity').upsert(
      { user_id: auth.userId, kind: 'visit', item_key: session },
      { onConflict: 'user_id,kind,item_key', ignoreDuplicates: true }
    );
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (reason) {
    console.error('[activity POST]', reason instanceof Error ? reason.message : reason);
    return Response.json({ error: '접속 기록 저장 실패' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const db = galleryClient();
    const profiles = await db.from('profiles').select('id,display_name').eq('status', 'approved').order('display_name');
    if (profiles.error) throw profiles.error;
    const counts: Record<string, { id: string; name: string; upload: number; like: number; comment: number; visit: number }> = {};
    for (const profile of profiles.data || []) counts[profile.id] = {
      id: profile.id, name: profile.display_name, upload: 0, like: 0, comment: 0, visit: 0,
    };
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await db.from('member_activity')
        .select('user_id,kind,item_key').order('user_id').order('kind').order('item_key').range(offset, offset + 999);
      if (error) throw error;
      for (const row of data || []) {
        const entry = counts[row.user_id];
        if (!entry) continue;
        if (row.kind in entry && typeof entry[row.kind as keyof typeof entry] === 'number') {
          const key = row.kind as 'upload' | 'like' | 'comment' | 'visit';
          entry[key]++;
        }
      }
      if (!data || data.length < 1000) break;
    }
    return Response.json({ members: Object.values(counts), self: auth.userId }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (reason) {
    console.error('[activity GET]', reason instanceof Error ? reason.message : reason);
    return Response.json({ error: '활동 통계를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
  }
}
