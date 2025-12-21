import { put, list } from '@vercel/blob';

export const config = {
  runtime: 'nodejs',
};

const LIKES_PATH = 'pulitzer_metadata/likes.json';

/**
 * Vercel Blob 스토리지에서 좋아요 메타데이터를 가져옵니다.
 * 항상 최신 데이터를 얻기 위해 캐시를 무효화하는 쿼리 스트링을 추가합니다.
 */
async function getLikesData() {
  try {
    const { blobs } = await list({ prefix: 'pulitzer_metadata/' });
    const targetBlob = blobs.find(b => b.pathname === LIKES_PATH);
    
    if (!targetBlob) {
      console.log('No existing likes metadata found.');
      return {};
    }
    
    // 캐시 방지를 위해 타임스탬프를 추가하여 Fetch
    const response = await fetch(`${targetBlob.url}?t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Pragma': 'no-cache', // Pragma is a legacy header, but kept for maximum compatibility.
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    });
    
    if (!response.ok) {
      console.error('Failed to fetch likes file from Blob Storage');
      return {};
    }
    
    const data = await response.json();
    return data && typeof data === 'object' ? data : {};
  } catch (error) {
    console.error('Error fetching likes metadata:', error);
    return {};
  }
}

export async function GET() {
  try {
    const data = await getLikesData();
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate', // Ensure no caching for GET requests
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Internal Server Error' }), { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { imageUrl, userName } = body;
    
    if (!imageUrl || !userName) {
      return new Response('Missing imageUrl or userName', { status: 400 });
    }

    // 1. 쓰기 직전에 최신 데이터를 다시 가져옴
    const likesData = await getLikesData();
    
    // 2. 좋아요 상태 토글
    const currentLikes = Array.isArray(likesData[imageUrl]) ? likesData[imageUrl] : [];
    const userIndex = currentLikes.indexOf(userName);

    if (userIndex > -1) {
      currentLikes.splice(userIndex, 1); // 좋아요 취소
    } else {
      currentLikes.push(userName); // 좋아요 추가
    }

    likesData[imageUrl] = currentLikes;

    // 3. 갱신된 데이터를 다시 저장
    // addRandomSuffix: false를 사용하여 동일한 경로의 파일을 덮어쓰도록 유도
    const updatedBlob = await put(LIKES_PATH, JSON.stringify(likesData), {
      access: 'public',
      addRandomSuffix: false,
      contentType: 'application/json',
      cacheControlMaxAge: 0, // 표준 HTTP Cache-Control 헤더 설정
      // Vercel CDN에 대한 명시적인 캐시 제어 헤더 추가
      headers: {
        'Vercel-CDN-Cache-Control': 'max-age=0, must-revalidate',
        'CDN-Cache-Control': 'max-age=0, must-revalidate', 
      },
    });

    console.log('Updated likes metadata at:', updatedBlob.url);

    return new Response(JSON.stringify(likesData), { 
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate' // Ensure no caching for POST responses
      }
    });
  } catch (error) {
    console.error('Error in POST /api/likes:', error);
    return new Response('Error updating likes', { status: 500 });
  }
}