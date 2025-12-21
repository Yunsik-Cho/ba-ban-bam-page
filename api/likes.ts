import { put, list } from '@vercel/blob';

export const config = {
  runtime: 'nodejs',
};
export const dynamic = 'force-dynamic';

const LIKES_PATH = 'pulitzer_metadata/likes.json';

/**
 * Vercel Blob 스토리지에서 좋아요 메타데이터를 가져옵니다.
 * 항상 최신 데이터를 얻기 위해 캐시를 무효화하는 쿼리 스트링을 추가합니다.
 */
async function getLikesData() {
  try {
    console.log(`[getLikesData] Attempting to list blobs with prefix: ${'pulitzer_metadata/'}`);
    const { blobs } = await list({ prefix: 'pulitzer_metadata/' });
    const targetBlob = blobs.find(b => b.pathname === LIKES_PATH);
    
    if (!targetBlob) {
      console.log(`[getLikesData] No existing likes metadata blob found at ${LIKES_PATH}. Returning empty object.`);
      return {};
    }
    
    console.log(`[getLikesData] Found likes metadata blob: ${targetBlob.url}. Fetching...`);
    // 캐시 방지를 위해 타임스탬프를 추가하여 Fetch
    const response = await fetch(`${targetBlob.url}?t=${Date.now()}`, {
      cache: 'no-store', // 브라우저 캐시 무효화
      headers: {
        // 모든 캐싱 계층에 대해 캐시 무효화를 명시
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache', // HTTP/1.0 하위 호환성을 위해 유지 (주로 Cache-Control로 대체됨)
        'Expires': '0', // 만료 시간을 즉시로 설정 (하위 호환성을 위해)
      }
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[getLikesData] Failed to fetch likes file from Blob Storage. Status: ${response.status}, Error: ${errorText}`);
      return {};
    }
    
    const data = await response.json();
    console.log(`[getLikesData] Successfully fetched likes data. Size: ${JSON.stringify(data).length} bytes`);
    return data && typeof data === 'object' ? data : {};
  } catch (error) {
    console.error('[getLikesData] Error fetching likes metadata:', error);
    return {};
  }
}

export async function GET(request: Request) {
  console.log('[API/likes GET] Received request.');
  try {
    const data = await getLikesData();
    console.log('[API/likes GET] Responding with likes data.');
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        // GET 요청에 대해서도 강력한 캐시 무효화 지시
        'Cache-Control': 'no-store, no-cache, must-revalidate', 
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  } catch (error) {
    console.error('[API/likes GET] Error:', error);
    return new Response(JSON.stringify({ error: 'Internal Server Error' }), { status: 500 });
  }
}

export async function POST(request: Request) {
  console.log('[API/likes POST] Received request.');
  try {
    const body = await request.json();
    const { imageUrl, userName } = body;
    
    if (!imageUrl || !userName) {
      console.warn('[API/likes POST] Missing imageUrl or userName in request body.');
      return new Response('Missing imageUrl or userName', { status: 400 });
    }
    console.log(`[API/likes POST] Processing like/unlike for imageUrl: ${imageUrl}, userName: ${userName}`);

    // 1. 쓰기 직전에 최신 데이터를 다시 가져옴 (Read-Modify-Write 패턴)
    const likesData = await getLikesData();
    console.log('[API/likes POST] Current likes data before modification:', JSON.stringify(likesData));
    
    // 2. 좋아요 상태 토글
    const currentLikes = Array.isArray(likesData[imageUrl]) ? likesData[imageUrl] : [];
    const userIndex = currentLikes.indexOf(userName);

    if (userIndex > -1) {
      currentLikes.splice(userIndex, 1); // 좋아요 취소
      console.log(`[API/likes POST] User ${userName} unliked ${imageUrl}.`);
    } else {
      currentLikes.push(userName); // 좋아요 추가
      console.log(`[API/likes POST] User ${userName} liked ${imageUrl}.`);
    }

    likesData[imageUrl] = currentLikes;
    // 디버깅용 로그는 한 줄로 유지
    console.log('[API/likes POST] Likes data after modification:', JSON.stringify(likesData));

    // 3. 갱신된 데이터를 다시 저장
    // addRandomSuffix: false를 사용하여 동일한 경로의 파일을 덮어쓰도록 유도
    // JSON.stringify(likesData, null, 2) 옵션을 사용하여 JSON을 보기 좋게(Pretty Print) 저장
    const updatedBlob = await put(LIKES_PATH, JSON.stringify(likesData, null, 2), {
      access: 'public',
      addRandomSuffix: false, // 동일한 경로를 덮어쓰도록 지시
      contentType: 'application/json',
      cacheControlMaxAge: 0, // 표준 HTTP Cache-Control 헤더 설정 (브라우저 캐시)
      // Vercel CDN에 대한 명시적인 캐시 제어 헤더 추가 (CDN 캐시)
      headers: {
        'Vercel-CDN-Cache-Control': 'max-age=0, must-revalidate', // Vercel CDN에 즉시 갱신 지시
        'CDN-Cache-Control': 'max-age=0, must-revalidate', // 일반 CDN에도 즉시 갱신 지시
      },
    });

    console.log('[API/likes POST] Successfully updated likes metadata at:', updatedBlob.url);

    return new Response(JSON.stringify(likesData), { 
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        // POST 응답에 대해서도 강력한 캐시 무효화 지시
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      }
    });
  } catch (error) {
    console.error('[API/likes POST] Error updating likes:', error);
    return new Response('Error updating likes', { status: 500 });
  }
}