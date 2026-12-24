import { list } from '@vercel/blob';
import { createClient } from '@supabase/supabase-js';

const bucket = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
}).storage.from('gallery-data');
const current = await bucket.download('likes.json');
if (current.error && !/not found/i.test(current.error.message)) throw current.error;
const supabaseLikes = current.data ? JSON.parse(await current.data.text()) : {};
const page = await list({ prefix: 'pulitzer_metadata/likes.json' });
const blob = page.blobs.find(item => item.pathname === 'pulitzer_metadata/likes.json');
let legacyLikes = {};
if (blob) {
  const response = await fetch(blob.url + '?t=' + Date.now(), { cache: 'no-store' });
  if (!response.ok) throw new Error('기존 좋아요 조회 실패');
  legacyLikes = await response.json();
}
const merged = { ...supabaseLikes };
for (const [url, members] of Object.entries(legacyLikes)) {
  merged[url] = [...new Set([...(merged[url] || []), ...(Array.isArray(members) ? members : [])])];
}
const backup = await bucket.upload('likes-backup-' + Date.now() + '.json', JSON.stringify(supabaseLikes), {
  contentType: 'application/json',
});
if (backup.error) throw backup.error;
const result = await bucket.upload('likes.json', JSON.stringify(merged), { contentType: 'application/json', upsert: true });
if (result.error) throw result.error;
console.log('좋아요 통합 완료, 사진 수', Object.keys(merged).length);
