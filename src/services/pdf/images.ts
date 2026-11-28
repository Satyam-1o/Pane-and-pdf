// Normalise any browser-decodable image to JPEG/PNG bytes that pdf-lib can embed.
import type { NormalizedImage } from '../../types/image';

export async function normalizeImage(file: File): Promise<NormalizedImage> {
  if (file.type === 'image/jpeg' || file.type === 'image/png') {
    return {
      buffer: await file.arrayBuffer(),
      type: file.type === 'image/png' ? 'png' : 'jpg',
    };
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(`"${file.name}" is not an image this browser can read.`);
  }
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not get a 2D canvas context.');
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('Could not encode image.'))),
      'image/png',
    );
  });
  canvas.width = 0;
  return { buffer: await blob.arrayBuffer(), type: 'png' };
}
