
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
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('List error:', error);
    return new Response(JSON.stringify({ error: 'Failed to list blobs' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
