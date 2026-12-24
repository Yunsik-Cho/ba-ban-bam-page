import { list } from '@vercel/blob';
import { requireUser } from './_auth.js';
import { galleryStorage } from './_galleryStorage.js';
import { createHash } from 'node:crypto';

export const config = {
  runtime: 'nodejs',
};
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  console.log('[API/list GET] Received request.');
  try {
    // pulitzer/ 접두사가 붙은 모든 블롭 목록을 가져옵니다.
    // list 함수는 BLOB_READ_WRITE_TOKEN 환경 변수가 없으면 에러를 던집니다.
    const blobs: Array<{ pathname: string; url: string; uploadedAt: string; thumbnailUrl?: string }> = [];
    const bucket = galleryStorage().from('photos');
    let legacyAvailable = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
    async function collectLegacy() {
      if (!process.env.BLOB_READ_WRITE_TOKEN) return;
      try {
        let cursor: string | undefined;
        do {
          const page = await list({ prefix: 'pulitzer/', cursor });
          blobs.push(...page.blobs.map(blob => {
            const hash = createHash('sha256').update(blob.url).digest('hex');
            const thumbnailUrl = /\.(jpe?g|png|webp)$/i.test(blob.pathname)
              ? bucket.getPublicUrl('gallery-thumbnails/legacy/' + hash + '.webp').data.publicUrl : undefined;
            return { ...blob, thumbnailUrl, uploadedAt: new Date(blob.uploadedAt).toISOString() };
          }));
          cursor = page.hasMore ? page.cursor : undefined;
        } while (cursor);
      } catch (error) { legacyAvailable = false; console.warn('기존 Blob 목록 조회 실패', error); }
    }
    async function collect(folder: string) {
      for (let offset = 0; ; offset += 100) {
        const { data, error } = await bucket.list(folder, { limit: 100, offset });
        if (error) throw error;
        await Promise.all((data || []).map(async item => {
          const path = folder + '/' + item.name;
          if (!item.id) await collect(path);
          else {
            const { data: url } = bucket.getPublicUrl(path);
            const thumbnailPath = path.replace(/^pulitzer\//, 'gallery-thumbnails/').replace(/\.[^.]+$/, '.webp');
            blobs.push({ pathname: path, url: url.publicUrl, thumbnailUrl: bucket.getPublicUrl(thumbnailPath).data.publicUrl, uploadedAt: item.created_at || new Date().toISOString() });
          }
        }));
        if (!data || data.length < 100) break;
      }
    }
    await Promise.all([collectLegacy(), collect('pulitzer')]);
    console.log(`[API/list GET] Found ${blobs.length} blobs in 'pulitzer/' prefix.`);

    return new Response(JSON.stringify(blobs), {
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        'X-Legacy-Archive-Available': String(legacyAvailable),
        // 항상 최신 목록을 가져오도록 강력한 캐시 제어
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  } catch (error: any) {
    console.error('[API/list GET] 목록 조회 오류:', error);
    
    let status = 500;
    let message = 'Internal Server Error';

    if (error.message && (error.message.includes('token') || error.message.includes('unauthorized') || error.message.includes('forbidden'))) {
      status = 500; // 클라이언트에는 500으로 전달하되, 메시지로 힌트 제공
      message = 'Vercel Blob Token is missing or invalid. Check your environment variables.';
    }

    return new Response(JSON.stringify({ error: message }), {
      status: status,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
