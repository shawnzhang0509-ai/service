/** A file to send along with a form. */
export interface Attachment {
  file: Blob;
  fileName: string;
}

export interface SitePhotoPayload extends Attachment {
  mediaKind: 'image' | 'video';
  /** Client-only blob URL for preview; not sent to the server. */
  previewUrl: string;
}
