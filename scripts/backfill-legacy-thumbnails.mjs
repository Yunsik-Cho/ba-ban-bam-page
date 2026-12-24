import { createHash } from 'node:crypto';
import { list } from '@vercel/blob';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';

const bucket = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
}).storage.from('photos');
const photos = [];
let cursor;
do {
  const page = await list({ prefix: 'pulitzer/', cursor });
  photos.push(...page.blobs.filter(item => /\.(jpe?g|png|webp)$/i.test(item.pathname)));
  cursor = page.hasMore ? page.cursor : undefined;
} while (cursor);
let next = 0, done = 0, failed = 0;
async function worker() {
  while (next < photos.length) {
    const photo = photos[next++];
    try {
      const response = await fetch(photo.url);
      if (!response.ok) throw new Error('사진 조회 실패');
      const image = await sharp(Buffer.from(await response.arrayBuffer()))
        .rotate().resize(640, 640, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
      const hash = createHash('sha256').update(photo.url).digest('hex');
      const result = await bucket.upload('gallery-thumbnails/legacy/' + hash + '.webp', image, {
        contentType: 'image/webp', upsert: true,
      });
      if (result.error) throw result.error;
      done++;
    } catch { failed++; }
  }
}
await Promise.all(Array.from({ length: 5 }, worker));
console.log('기존 사진 썸네일 생성', done, '실패', failed);
