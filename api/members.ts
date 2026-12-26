import { createClient } from '@supabase/supabase-js';
import { createSupabaseContext } from '@supabase/server';

function adminClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('서버 Supabase 환경 변수가 필요합니다.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function POST(request: Request) {
  const { data: context, error: authError } = await createSupabaseContext(request, { auth: 'user' });
  const userId = context?.userClaims?.id;
  if (authError || !userId) return Response.json({ error: '로그인이 필요합니다.' }, { status: 401 });

  try {
    const db = adminClient();
    const { data: admin, error: adminError } = await db.from('profiles')
      .select('role,status').eq('id', userId).maybeSingle();
    if (adminError || admin?.role !== 'admin' || admin.status !== 'approved') {
      return Response.json({ error: '승인된 관리자만 회원을 추가할 수 있습니다.' }, { status: 403 });
    }

    const body = await request.json();
    if (body.action === 'update') {
      const id = typeof body.id === 'string' ? body.id : '';
      const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id)) {
        return Response.json({ error: '회원 계정을 확인해 주세요.' }, { status: 400 });
      }
      if (!displayName || displayName.length > 40) {
        return Response.json({ error: '표시 이름은 1~40자로 입력해 주세요.' }, { status: 400 });
      }
      if (password && (password.length < 8 || password.length > 72)) {
        return Response.json({ error: '새 비밀번호는 8~72자로 입력해 주세요.' }, { status: 400 });
      }
      if (id === userId) return Response.json({ error: '현재 로그인한 관리자 계정은 여기서 변경할 수 없습니다.' }, { status: 400 });

      const { data: target, error: targetError } = await db.auth.admin.getUserById(id);
      if (targetError || !target.user) return Response.json({ error: '회원 계정을 찾지 못했습니다.' }, { status: 404 });
      const { error: updateError } = await db.auth.admin.updateUserById(id, {
        user_metadata: { ...target.user.user_metadata, display_name: displayName },
        ...(password ? { password } : {}),
      });
      if (updateError) {
        const duplicate = /duplicate|unique|already/i.test(updateError.message);
        return Response.json({ error: duplicate ? '이미 사용 중인 이름입니다.' : '회원 정보를 변경하지 못했습니다.' }, { status: duplicate ? 409 : 400 });
      }
      return Response.json({ ok: true, passwordChanged: Boolean(password) });
    }

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return Response.json({ error: '이메일 주소를 확인해 주세요.' }, { status: 400 });
    }
    if (!displayName || displayName.length > 40) {
      return Response.json({ error: '표시 이름은 1~40자로 입력해 주세요.' }, { status: 400 });
    }
    if (password.length < 8 || password.length > 72) {
      return Response.json({ error: '비밀번호는 8~72자로 입력해 주세요.' }, { status: 400 });
    }

    const { data, error } = await db.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: displayName },
    });
    if (error) {
      const duplicate = /already|registered|exists|duplicate/i.test(error.message);
      return Response.json({ error: duplicate ? '이미 등록된 이메일입니다.' : '계정을 만들지 못했습니다. 입력한 값을 확인해 주세요.' }, { status: duplicate ? 409 : 400 });
    }
    return Response.json({ ok: true, id: data.user.id });
  } catch (error) {
    console.error('[members POST]', error instanceof Error ? error.message : error);
    return Response.json({ error: '계정을 만들지 못했습니다. 서버 설정을 확인해 주세요.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { data: context, error: authError } = await createSupabaseContext(request, { auth: 'user' });
  const userId = context?.userClaims?.id;
  if (authError || !userId) return Response.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  try {
    const db = adminClient();
    const { data: admin, error: adminError } = await db.from('profiles')
      .select('role,status').eq('id', userId).maybeSingle();
    if (adminError || admin?.role !== 'admin' || admin.status !== 'approved') {
      return Response.json({ error: '승인된 관리자만 회원을 삭제할 수 있습니다.' }, { status: 403 });
    }
    const body = await request.json();
    const id = typeof body.id === 'string' ? body.id : '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return Response.json({ error: '회원 계정을 확인해 주세요.' }, { status: 400 });
    }
    if (id === userId) return Response.json({ error: '현재 로그인한 관리자 계정은 삭제할 수 없습니다.' }, { status: 400 });
    const { data: target, error: targetError } = await db.from('profiles')
      .select('id,role').eq('id', id).maybeSingle();
    if (targetError || !target) return Response.json({ error: '회원 계정을 찾지 못했습니다.' }, { status: 404 });
    if (target.role === 'admin') {
      const { count, error: countError } = await db.from('profiles').select('id', { count: 'exact', head: true })
        .eq('role', 'admin').eq('status', 'approved');
      if (countError) throw countError;
      if ((count || 0) <= 1) return Response.json({ error: '마지막 관리자는 삭제할 수 없습니다.' }, { status: 409 });
    }
    for (const tableName of ['dodge_game_records', 'reaction_records', 'dodge_records']) {
      const { error: recordError } = await db.from(tableName).delete().eq('user_id', id);
      if (recordError && recordError.code !== '42P01') throw recordError;
    }
    const { error } = await db.auth.admin.deleteUser(id);
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (error) {
    console.error('[members DELETE]', error instanceof Error ? error.message : error);
    return Response.json({ error: '회원을 삭제하지 못했습니다.' }, { status: 500 });
  }
}
