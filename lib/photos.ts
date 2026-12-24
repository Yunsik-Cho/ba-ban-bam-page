// 휴대폰 사진을 업로드 전에 화면 표시용 JPEG로 줄입니다.
export async function preparePhoto(file: File): Promise<File> {
  let source: Blob = file;
  const isHeic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
  if (isHeic) {
    try {
      const { default: convertHeic } = await import('heic2any');
      const converted = await convertHeic({ blob: file, toType: 'image/jpeg', quality: 0.85 });
      source = Array.isArray(converted) ? converted[0] : converted;
    } catch {
      throw new Error('아이폰 사진을 변환하지 못했습니다. 사진 앱에서 JPG로 내보낸 뒤 다시 선택해 주세요.');
    }
  }
  const url = URL.createObjectURL(source);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('사진을 읽을 수 없습니다. JPG, PNG 또는 WebP 사진을 선택해 주세요.'));
      image.src = url;
    });
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('사진 크기를 확인할 수 없습니다.');
    const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('사진을 처리할 수 없습니다.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    let blob: Blob | null = null;
    for (const quality of [0.78, 0.65, 0.5, 0.38]) {
      blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (blob && blob.size <= 700 * 1024) break;
    }
    if (!blob || blob.size > 700 * 1024) throw new Error('사진 용량을 줄이지 못했습니다. 다른 사진을 선택해 주세요.');
    return new File([blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function encodePhotoName(name: string): string {
  return btoa(Array.from(new TextEncoder().encode(name), byte => String.fromCharCode(byte)).join(''))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodePhotoName(value: string): string {
  try {
    const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
    return new TextDecoder().decode(Uint8Array.from(atob(base64), char => char.charCodeAt(0)));
  } catch { return ''; }
}
