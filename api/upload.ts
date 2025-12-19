import { put } from '@vercel/blob';

/**
 * Vercel Blob 업로드 API 핸들러
 * 사용법: POST /api/upload?filename=pulitzer/1/1734567890-image.png
 */
export const config = {
  runtime: 'edge',
};

export default async function handler(request: Request) {
  // POST 메서드만 허용
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const filename = searchParams.get('filename');

    // 파일명 파라미터 확인
    if (!filename) {
      return new Response(
        JSON.stringify({ error: 'Missing filename parameter' }), 
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 요청 본문 확인
    if (!request.body) {
      return new Response(
        JSON.stringify({ error: 'Missing request body' }), 
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    /**
     * @vercel/blob의 put 함수를 사용하여 업로드 수행
     * access: 'public'으로 설정하여 생성된 URL을 누구나 볼 수 있게 합니다.
     * contentType은 클라이언트에서 보낸 헤더를 따르거나 기본값을 사용합니다.
     */
    const blob = await put(filename, request.body, {
      access: 'public',
      contentType: request.headers.get('content-type') || 'application/octet-stream',
      addRandomSuffix: false, // App.tsx에서 이미 타임스탬프를 포함하므로 추가 접미사 생략 가능
    });

    // 업로드된 blob 정보(url 포함)를 JSON으로 반환
    return new Response(JSON.stringify(blob), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.error('Vercel Blob Upload Error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to upload to storage' }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }
}
