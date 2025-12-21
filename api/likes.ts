import { put, list } from '@vercel/blob';

export const config = {
  runtime: 'nodejs',
};
export const dynamic = 'force-dynamic';

const LIKES_PATH = 'pulitzer_metadata/likes.json';

/**
 * Vercel Blob 스토리지에서 좋아요 메타데이터를 가져옵니다.
 * 강력한 캐시 무효화를 적용하여 최신 상태를 보장합니다.
 */
async function getLikesData() {
  try {
    // prefix를 파일 전체 경로로 지정하여 불필요한 스캔을 줄임
    const { blobs } = await list({ prefix: LIKES_PATH, limit: 1 });
    
    // 정확히 일치하는 파일 찾기
    const targetBlob = blobs.find(b => b.pathname === LIKES_PATH);
    
    if (!targetBlob) {
      console.log(`[getLikesData] No existing likes metadata blob found at ${LIKES_PATH}. Returning empty object.`);
      return {};
    }
    
    console.log(`[getLikesData] Found blob URL: ${targetBlob.url}`);

    // 캐시 방지를 위해 타임스탬프와 난수를 조합
    const cacheBuster = `${Date.now()}-${Math.random()}`;
    const response = await fetch(`${targetBlob.url}?t=${cacheBuster}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache',
      }
    });
    
    if (!response.ok) {
      if (response.status === 404) return {}; // 파일이 진짜 없는 경우
      throw new Error(`Failed to fetch blob: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    return data && typeof data === 'object' ? data : {};
  } catch (error) {
    console.error('[getLikesData] Critical Error:', error);
    throw error; // 에러를 상위로 전파하여 잘못된 덮어쓰기 방지
  }
}

export async function GET(request: Request) {
  try {
    const data = await getLikesData();
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate', 
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  } catch (error) {
    console.error('[API/likes GET] Error:', error);
    // 읽기 실패 시 500 에러 반환 (빈 객체 반환 X)
    return new Response(JSON.stringify({ error: 'Failed to sync data' }), { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { imageUrl, userName } = body;
    
    if (!imageUrl || !userName) {
      return new Response('Missing imageUrl or userName', { status: 400 });
    }

    // 1. 최신 데이터 읽기 (실패 시 여기서 에러 발생하여 중단됨)
    const likesData = await getLikesData();
    
    // 2. 좋아요 상태 토글 (Set을 사용하여 중복 방지)
    const currentLikesList = Array.isArray(likesData[imageUrl]) ? likesData[imageUrl] : [];
    // Set으로 변환하여 중복 제거 및 빠른 조회
    const likesSet = new Set(currentLikesList);

    const wasLiked = likesSet.has(userName);

    if (wasLiked) {
      likesSet.delete(userName); // 좋아요 취소
      console.log(`[API/likes] ${userName} unliked ${imageUrl}`);
    } else {
      likesSet.add(userName); // 좋아요 추가
      console.log(`[API/likes] ${userName} liked ${imageUrl}`);
    }

    // 다시 배열로 변환
    likesData[imageUrl] = Array.from(likesSet);

    // 3. 데이터 저장
    const updatedBlob = await put(LIKES_PATH, JSON.stringify(likesData, null, 2), {
      access: 'public',
      addRandomSuffix: false,
      contentType: 'application/json',
      cacheControlMaxAge: 0,
    });

    return new Response(JSON.stringify(likesData), { 
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      }
    });
  } catch (error) {
    console.error('[API/likes POST] Error:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}