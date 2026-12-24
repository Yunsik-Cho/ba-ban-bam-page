import { createSupabaseContext } from '@supabase/server';

export async function requireUser(request: Request) {
  const { data, error } = await createSupabaseContext(request, { auth: 'user' });
  if (error || !data?.userClaims?.id) {
    return {
      response: Response.json({ error: 'Authentication required' }, { status: 401 }),
      userId: null,
    };
  }

  const { data: profile, error: profileError } = await data.supabase
    .from('profiles')
    .select('status')
    .eq('id', data.userClaims.id)
    .maybeSingle();
  if (profileError || profile?.status !== 'approved') {
    return {
      response: Response.json({ error: 'Membership approval required' }, { status: 403 }),
      userId: null,
    };
  }

  return { response: null, userId: data.userClaims.id };
}

