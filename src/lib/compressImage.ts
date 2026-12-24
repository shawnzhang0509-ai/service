import type { Attachment } from '@/types';

const MAX_WIDTH = 1600;
const MAX_BYTES = 1.5 * 1024 * 1024;
const JPEG_QUALITY_START = 0.85;

export async function compressImageFile(file: File): Promise<Attachment> {
  if (!file.type.startsWith('image/')) {
    throw new Error('NOT_IMAGE');
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('CANVAS');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  let quality = JPEG_QUALITY_START;
  let blob = await canvasToBlob(canvas, quality);
  while (blob.size > MAX_BYTES && quality > 0.4) {
    quality -= 0.1;
    blob = await canvasToBlob(canvas, quality);
  }

  return { file: blob, fileName: file.name.replace(/\.[^.]+$/, '') + '.jpg' };
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('BLOB'))), 'image/jpeg', quality);
  });
}
