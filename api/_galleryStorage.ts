import { createClient } from '@supabase/supabase-js';

export function galleryClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Supabase 저장소 환경 변수가 필요합니다.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function galleryStorage() {
  return galleryClient().storage;
}

export async function ensureGalleryBucket(name: string, isPublic: boolean) {
  const storage = galleryStorage();
  const { data: buckets, error: listError } = await storage.listBuckets();
  if (listError) throw listError;
  if (!buckets?.some(bucket => bucket.name === name)) {
    const { error } = await storage.createBucket(name, { public: isPublic });
    if (error && !/already exists|duplicate/i.test(error.message)) throw error;
  }
  return storage.from(name);
}
