
import { put, list } from '@vercel/blob';

export const config = {
  runtime: 'nodejs',
};

const LIKES_PATH = 'pulitzer_metadata/likes.json';

async function getLikesData() {
  try {
    const { blobs } = await list({ prefix: LIKES_PATH });
    if (blobs.length === 0) return {};
    
    // 가장 최근의 likes.json 파일을 가져옵니다.
    const latestBlob = blobs.sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime())[0];
    const response = await fetch(latestBlob.url);
    if (!response.ok) return {};
    return await response.json();
  } catch (error) {
    console.error('Error fetching likes:', error);
    return {};
  }
}

export async function GET() {
  const data = await getLikesData();
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function POST(request: Request) {
  try {
    const { imageUrl, userName } = await request.json();
    if (!imageUrl || !userName) {
      return new Response('Missing imageUrl or userName', { status: 400 });
    }

    const likesData = await getLikesData();
    
    // 해당 이미지의 좋아요 리스트 가져오기
    const currentLikes = likesData[imageUrl] || [];
    const userIndex = currentLikes.indexOf(userName);

    if (userIndex > -1) {
      // 이미 좋아요를 눌렀다면 제거 (토글)
      currentLikes.splice(userIndex, 1);
    } else {
      // 새로 좋아요 추가
      currentLikes.push(userName);
    }

    likesData[imageUrl] = currentLikes;

    // 업데이트된 데이터를 다시 Blob에 저장 (기존 파일 덮어쓰기 유도)
    const blob = await put(LIKES_PATH, JSON.stringify(likesData), {
      access: 'public',
      addRandomSuffix: false, // 고정된 경로 사용
    });

    return new Response(JSON.stringify(likesData), { status: 200 });
  } catch (error) {
    console.error('Error updating likes:', error);
    return new Response('Update failed', { status: 500 });
  }
}
