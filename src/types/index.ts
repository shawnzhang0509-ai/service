export interface SitePhotoPayload {
  mediaKind: 'image' | 'video';
  mimeType: string;
  fileName: string;
  /** Client-only blob URL for preview; not sent to the server. */
  previewUrl: string;
  /** Present for images after compression. */
  base64?: string;
  /** Present for videos — uploaded in chunks on form submit. */
  file?: File;
}

export type SitePhotoSubmitPayload =
  | { base64: string; mimeType: string; fileName: string }
  | { url: string; mimeType: string; fileName: string };
