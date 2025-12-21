import { list } from '@vercel/blob';

export const config = {
  runtime: 'nodejs',
};

export async function GET() {
  console.log('[API/list GET] Received request.');
  try {
    // pulitzer/ 접두사가 붙은 모든 블롭 목록을 가져옵니다.
    const { blobs } = await list({
      prefix: 'pulitzer/',
    });
    console.log(`[API/list GET] Found ${blobs.length} blobs in 'pulitzer/' prefix.`);

    return new Response(JSON.stringify(blobs), {
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        // 항상 최신 목록을 가져오도록 강력한 캐시 제어
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  } catch (error) {
    console.error('[API/list GET] 목록 조회 오류:', error);
    return new Response(JSON.stringify({ error: '블롭 목록을 가져오지 못했습니다.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}