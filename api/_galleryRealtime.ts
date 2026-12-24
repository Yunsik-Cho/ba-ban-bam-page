import { galleryClient } from './_galleryStorage.js';

export async function broadcastGalleryEvent(topic: string, event: string, payload: Record<string, unknown>) {
  const client = galleryClient();
  const channel = client.channel(topic);
  try {
    const result = await channel.httpSend(event, payload, { timeout: 3000 });
    if (result.success === false) console.warn('실시간 알림 전송 실패', result.status);
  } catch (error) {
    console.warn('실시간 알림 전송 실패', error);
  } finally {
    await client.removeChannel(channel);
  }
}
