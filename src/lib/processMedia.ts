import { compressImageFile } from '@/lib/compressImage';
import type { SitePhotoPayload } from '@/types';

/** The biggest video brain takes. */
const VIDEO_MAX_BYTES = 50 * 1024 * 1024;

export async function processMediaFile(file: File): Promise<SitePhotoPayload> {
  if (file.type.startsWith('image/')) {
    const photo = await compressImageFile(file);
    return { ...photo, mediaKind: 'image', previewUrl: URL.createObjectURL(photo.file) };
  }

  if (file.type.startsWith('video/')) {
    if (file.size > VIDEO_MAX_BYTES) {
      throw new Error('VIDEO_TOO_LARGE');
    }
    return { file, fileName: file.name, mediaKind: 'video', previewUrl: URL.createObjectURL(file) };
  }

  throw new Error('INVALID_TYPE');
}
