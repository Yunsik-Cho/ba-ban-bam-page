import { createClient } from '@supabase/supabase-js';

const db = createClient(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
const rows = [];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function add(user, kind, key) {
  if (typeof user === 'string' && uuid.test(user) && typeof key === 'string')
    rows.push({ user_id: user, kind, item_key: key });
}
async function walk(bucket, folder, visit) {
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await bucket.list(folder, { limit: 100, offset, sortBy: { column: 'name', order: 'asc' } });
    if (error) throw error;
    for (const item of data || []) {
      const path = folder + '/' + item.name;
      if (!item.id) await walk(bucket, path, visit);
      else await visit(path);
    }
    if (!data || data.length < 100) break;
  }
}
const photos = db.storage.from('photos');
await walk(photos, 'pulitzer', async path => add(path.split('/')[1], 'upload', path));
const gallery = db.storage.from('gallery-data');
const likes = await gallery.download('likes.json');
if (likes.error && !/not found/i.test(likes.error.message)) throw likes.error;
if (likes.data) {
  for (const [url, users] of Object.entries(JSON.parse(await likes.data.text())))
    if (Array.isArray(users)) for (const user of users) add(user, 'like', url);
}
await walk(gallery, 'gallery_comments', async path => {
  const { data, error } = await gallery.download(path);
  if (error) throw error;
  const comment = JSON.parse(await data.text());
  add(comment.userId, 'comment', comment.id);
});
for (let i = 0; i < rows.length; i += 200) {
  const { error } = await db.from('member_activity').upsert(rows.slice(i, i + 200), {
    onConflict: 'user_id,kind,item_key', ignoreDuplicates: true
  });
  if (error) throw error;
}
console.log('기존 활동 집계 완료:', rows.length);
