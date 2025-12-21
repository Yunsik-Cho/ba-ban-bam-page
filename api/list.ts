import { list } from '@vercel/blob';

export const config = {
  runtime: 'nodejs',
};

export async function GET() {
  try {
    // pulitzer/ 접두사가 붙은 모든 블롭 목록을 가져옵니다.
    const { blobs } = await list({
      prefix: 'pulitzer/',
    });

    return new Response(JSON.stringify(blobs), {
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache'
      },
    });
  } catch (error) {
    console.error('목록 조회 오류:', error);
    return new Response(JSON.stringify({ error: '블롭 목록을 가져오지 못했습니다.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
