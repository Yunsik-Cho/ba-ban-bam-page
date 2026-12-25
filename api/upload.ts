import { requireUser } from './_auth.js';
import { ensureGalleryBucket } from './_galleryStorage.js';
import sharp from 'sharp';
import { recordActivity } from './_activity.js';

export const config = {
  runtime: 'nodejs',
};

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  const { searchParams } = new URL(request.url);
  const filename = searchParams.get('filename');

  if (!filename || !request.body) {
    return new Response('Missing filename or body', { status: 400 });
  }
  if (!filename.startsWith(`pulitzer/${auth.userId}/`)) {
    return new Response('Upload path must belong to the signed-in user', { status: 403 });
  }

  try {
    const bytes = await request.arrayBuffer();
    if (!bytes.byteLength || bytes.byteLength > 3 * 1024 * 1024) {
      return Response.json({ error: '사진은 3MB 이하로 올려주세요.' }, { status: 400 });
    }
    const bucket = await ensureGalleryBucket('photos', true);
    const { error } = await bucket.upload(filename, bytes, { contentType: 'image/jpeg' });
    if (error) throw error;
    await recordActivity(auth.userId!, 'upload', filename);
    const { data } = bucket.getPublicUrl(filename);
    const thumbnailPath = filename.replace(/^pulitzer\//, 'gallery-thumbnails/').replace(/\.[^.]+$/, '.webp');
    let thumbnailUrl: string | undefined;
    try {
      const thumbnail = await sharp(Buffer.from(bytes)).rotate().resize(640, 640, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
      const result = await bucket.upload(thumbnailPath, thumbnail, { contentType: 'image/webp', upsert: true });
      if (!result.error) thumbnailUrl = bucket.getPublicUrl(thumbnailPath).data.publicUrl;
    } catch (error) { console.warn('썸네일 생성 실패', error); }
    return Response.json({ url: data.publicUrl, thumbnailUrl });
  } catch (error) {
    console.error('갤러리 사진 저장 실패', error);
    return Response.json({ error: '사진을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
  }
}
