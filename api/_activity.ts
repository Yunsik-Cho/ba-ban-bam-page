import { galleryClient } from './_galleryStorage.js';

export async function recordActivity(userId: string, kind: 'upload' | 'like' | 'comment', key: string, remove = false) {
  try {
    const table = galleryClient().from('member_activity');
    const { error } = remove
      ? await table.delete().eq('user_id', userId).eq('kind', kind).eq('item_key', key)
      : await table.upsert({ user_id: userId, kind, item_key: key }, { onConflict: 'user_id,kind,item_key', ignoreDuplicates: true });
    if (error) throw error;
  } catch (error) { console.warn('활동 통계 저장 실패', error); }
}
