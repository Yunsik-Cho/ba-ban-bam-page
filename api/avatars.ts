import { copy, list, put } from '@vercel/blob';
import { requireUser } from './_auth.js';
import { createSupabaseContext } from '@supabase/server';

export const config = { runtime: 'nodejs' };

async function avatarBlobs(prefix: string) {
  const blobs: Awaited<ReturnType<typeof list>>['blobs'] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, cursor });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return blobs;
}

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const { data: session } = await createSupabaseContext(request, { auth: 'user' });
    const { data, error } = await session!.supabase.rpc('organization_avatars');
    if (error) throw error;
    return Response.json(Object.fromEntries((data || []).map((row: { display_name: string; avatar_url: string }) =>
      [row.display_name.trim(), row.avatar_url])), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return Response.json({ error: '사진 목록을 불러오지 못했습니다.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const form = await request.formData();
    const name = String(form.get('name') || '').trim();
    const file = form.get('file');
    const previousUrl = String(form.get('previousUrl') || '');
    if (!name || name.length > 40) return Response.json({ error: '표시 이름을 확인해 주세요.' }, { status: 400 });
    const encoded = Buffer.from(name, 'utf8').toString('base64url');
    const prefix = `member-avatars/${auth.userId}/`;
    const timestamp = Date.now();
    let blob;
    if (file && typeof file !== 'string') {
      const extension = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as Record<string, string>)[file.type];
      if (!extension || file.size > 3 * 1024 * 1024) return Response.json({ error: 'JPG, PNG, WebP 사진을 3MB 이하로 선택해 주세요.' }, { status: 400 });
      blob = await put(`${prefix}${timestamp}-${encoded}.${extension}`, file, { access: 'public', contentType: file.type, addRandomSuffix: false });
    } else if (previousUrl) {
      const ownBlobs = await avatarBlobs(prefix);
      const source = ownBlobs.find(item => item.url === previousUrl);
      const extension = source?.pathname.split('.').pop();
      if (!source || !extension || !['jpg', 'png', 'webp'].includes(extension)) return Response.json({ error: '기존 사진을 찾을 수 없습니다.' }, { status: 400 });
      blob = await copy(source.url, `${prefix}${timestamp}-${encoded}.${extension}`, { access: 'public', addRandomSuffix: false });
    } else {
      return Response.json({ error: '사진을 선택해 주세요.' }, { status: 400 });
    }
    return Response.json({ url: blob.url });
  } catch {
    return Response.json({ error: '사진을 저장하지 못했습니다.' }, { status: 500 });
  }
}
