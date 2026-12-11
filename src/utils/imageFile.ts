const MAX_IMAGE_EDGE = 1800;
const JPEG_QUALITY = 0.85;
const SMALL_FILE_BYTES = 700 * 1024;

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * 把本地照片转为可持久化的 data URL。
 * 大图会先按最长边 1800px 缩放并转成 JPEG，避免整张原图以 base64 塞进 localStorage。
 */
export async function imageFileToDataUrl(file: File): Promise<string> {
  if (
    !file.type.startsWith('image/') ||
    file.type === 'image/gif' ||
    file.type === 'image/svg+xml'
  ) {
    return readAsDataUrl(file);
  }

  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const longestEdge = Math.max(bitmap.width, bitmap.height);

    if (longestEdge <= MAX_IMAGE_EDGE && file.size <= SMALL_FILE_BYTES) {
      bitmap.close();
      return readAsDataUrl(file);
    }

    const scale = Math.min(1, MAX_IMAGE_EDGE / longestEdge);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return readAsDataUrl(file);
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY);
    });
    if (!blob) return readAsDataUrl(file);
    return await readAsDataUrl(blob);
  } catch {
    return readAsDataUrl(file);
  }
}
