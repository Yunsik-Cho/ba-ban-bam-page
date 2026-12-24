import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';

const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const bucket = client.storage.from('photos');
let count = 0;
async function visit(folder) {
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await bucket.list(folder, { limit: 100, offset });
    if (error) throw error;
    for (const item of data || []) {
      const path = folder + '/' + item.name;
      if (!item.id) { await visit(path); continue; }
      const source = await bucket.download(path);
      if (source.error) throw source.error;
      const thumbnail = await sharp(Buffer.from(await source.data.arrayBuffer()))
        .rotate().resize(640, 640, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
      const target = path.replace(/^pulitzer\//, 'gallery-thumbnails/').replace(/\.[^.]+$/, '.webp');
      const result = await bucket.upload(target, thumbnail, { contentType: 'image/webp', upsert: true });
      if (result.error) throw result.error;
      count++;
    }
    if (!data || data.length < 100) break;
  }
}
await visit('pulitzer');
console.log('목록용 이미지 생성 완료:', count);
