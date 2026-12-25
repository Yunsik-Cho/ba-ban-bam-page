import { galleryClient, galleryStorage } from './_galleryStorage.js';
import { requireUser } from './_auth.js';
import { recordActivity } from './_activity.js';

async function readLikes(): Promise<Record<string, string[]>> {
  const bucket = galleryStorage().from('gallery-data');
  const { data, error } = await bucket.download('likes.json');
  if (error) {
    if (/not found/i.test(error.message)) return {};
    throw error;
  }
  return JSON.parse(await data.text());
}

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    return Response.json(await readLikes(), { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: '좋아요를 불러오지 못했습니다.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const { imageUrl, liked } = await request.json();
    if (typeof imageUrl !== 'string' || typeof liked !== 'boolean') {
      return Response.json({ error: '좋아요 요청을 확인해 주세요.' }, { status: 400 });
    }
    let filename: string;
    try { filename = new URL(imageUrl).pathname.split('/').pop() || ''; }
    catch { return Response.json({ error: '사진 주소를 확인해 주세요.' }, { status: 400 }); }
    const year = Number(filename.match(/^(20\d{2})-/)?.[1] || 2025);
    if (year === 2025) {
      return Response.json({ error: '2025년 퓰리처상 좋아요는 종료되었습니다.' }, { status: 403 });
    }
    const likes = await readLikes();
    const members = new Set(Array.isArray(likes[imageUrl]) ? likes[imageUrl] : []);
    if (liked) members.add(auth.userId!);
    else members.delete(auth.userId!);
    likes[imageUrl] = [...members];
    const bucket = galleryStorage().from('gallery-data');
    const { error } = await bucket.upload('likes.json', JSON.stringify(likes), { contentType: 'application/json', upsert: true });
    if (error) throw error;
    await recordActivity(auth.userId!, 'like', imageUrl, !liked);
    // 저장이 완료된 뒤 서버에서 모든 갤러리 화면으로 변경된 수를 알립니다.
    const realtime = galleryClient();
    const channel = realtime.channel('gallery-updates');
    try {
      const result = await channel.httpSend('likes-changed', { imageUrl, count: members.size });
      if (result.success === false) console.warn('좋아요 실시간 알림 전송 실패', result.status);
    } catch (error) {
      console.warn('좋아요 실시간 알림 전송 실패', error);
    } finally {
      await realtime.removeChannel(channel);
    }
    return Response.json(likes, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: '좋아요를 저장하지 못했습니다.' }, { status: 500 });
  }
}
