import { createHash, randomUUID } from 'node:crypto';
import { list } from '@vercel/blob';
import { requireUser } from './_auth.js';
import { galleryStorage } from './_galleryStorage.js';
import { recordActivity } from './_activity.js';

function commentPrefix(imageUrl: string) {
  return 'gallery_comments/' + createHash('sha256').update(imageUrl).digest('hex') + '/';
}

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  const imageUrl = new URL(request.url).searchParams.get('imageUrl');
  if (!imageUrl) return Response.json({ error: '사진 주소가 필요합니다.' }, { status: 400 });
  try {
    const readSupabase = async () => {
      const comments: unknown[] = [];
      const bucket = galleryStorage().from('gallery-data');
      const folder = commentPrefix(imageUrl).replace(/\/$/, '');
      for (let offset = 0; ; offset += 100) {
        const { data: files, error } = await bucket.list(folder, { limit: 100, offset });
        if (error) throw error;
        const rows = await Promise.all((files || []).map(async file => {
          const result = await bucket.download(folder + '/' + file.name);
          if (result.error) throw result.error;
          return JSON.parse(await result.data.text());
        }));
        comments.push(...rows);
        if (!files || files.length < 100) break;
      }
      return comments;
    };
    const readLegacy = async () => {
      const comments: unknown[] = [];
      if (!process.env.BLOB_READ_WRITE_TOKEN) return comments;
      let cursor: string | undefined;
      do {
        const page = await list({ prefix: commentPrefix(imageUrl), cursor });
        const items = await Promise.all(page.blobs.map(async blob => {
          const response = await fetch(blob.url, { cache: 'no-store' });
          if (!response.ok) throw new Error('댓글 조회 실패');
          return response.json();
        }));
        comments.push(...items);
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
      return comments;
    };
    const [current, legacy] = await Promise.all([readSupabase(), readLegacy()]);
    return Response.json([...current, ...legacy], { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: '댓글을 불러오지 못했습니다.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const { imageUrl, text, displayName } = await request.json();
    if (typeof imageUrl !== 'string' || typeof text !== 'string' || !text.trim() || text.trim().length > 500) {
      return Response.json({ error: '댓글은 1~500자로 입력하세요.' }, { status: 400 });
    }
    const comment = {
      id: randomUUID(), userId: auth.userId,
      displayName: typeof displayName === 'string' ? displayName.slice(0, 80) : '회원',
      text: text.trim(), createdAt: new Date().toISOString(),
    };
    const path = commentPrefix(imageUrl) + comment.id + '.json';
    const bucket = galleryStorage().from('gallery-data');
    const { error } = await bucket.upload(path, JSON.stringify(comment), { contentType: 'application/json' });
    if (error) throw error;
    await recordActivity(auth.userId!, 'comment', comment.id);
    return Response.json(comment);
  } catch {
    return Response.json({ error: '댓글을 저장하지 못했습니다.' }, { status: 500 });
  }
}
