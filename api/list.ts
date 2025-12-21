import { list } from '@vercel/blob';

export const config = {
  runtime: 'nodejs',
};
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  console.log('[API/list GET] Received request.');
  try {
    // pulitzer/ 접두사가 붙은 모든 블롭 목록을 가져옵니다.
    // list 함수는 BLOB_READ_WRITE_TOKEN 환경 변수가 없으면 에러를 던집니다.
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