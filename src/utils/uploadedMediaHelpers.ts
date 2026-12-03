import type { UploadedMediaKind } from '../types/studio.ts';

export const MAX_VIDEO_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

export const VIDEO_AND_ANIMATION_ACCEPT =
  'video/mp4,video/webm,video/quicktime,video/ogg,image/gif,image/webp,image/apng,image/svg+xml,.mp4,.webm,.mov,.ogv,.gif,.webp,.apng,.svg';

export const OBJECT_MEDIA_ACCEPT =
  'image/png,image/jpeg,image/webp,image/svg+xml,image/gif,image/apng,video/mp4,video/webm,video/quicktime,video/ogg,.png,.jpg,.jpeg,.webp,.svg,.gif,.apng,.mp4,.webm,.mov,.ogv';

export const BACKGROUND_MEDIA_ACCEPT =
  'image/png,image/jpeg,image/webp,image/svg+xml,image/gif,image/apng';

export function detectUploadedFileMediaKind(file: {
  type?: string;
  name?: string;
}): UploadedMediaKind {
  const mime = (file.type || '').trim().toLowerCase();
  const name = (file.name || '').trim().toLowerCase();

  if (mime.startsWith('video/') || /\.(mp4|webm|mov|ogv|m4v)$/.test(name)) {
    return 'video';
  }
  if (mime === 'image/gif' || mime === 'image/apng' || /\.(gif|apng)$/.test(name)) {
    return 'animation';
  }
  return 'image';
}

export function isVideoMediaUrl(
  url: string | undefined,
  mediaKind?: UploadedMediaKind
): boolean {
  if (mediaKind === 'video') return true;
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('data:video/')) return true;
  return /\.(mp4|webm|mov|ogv|m4v)(\?|#|$)/i.test(trimmed);
}

export function isAnimationMediaItem(
  url: string | undefined,
  mediaKind?: UploadedMediaKind
): boolean {
  if (mediaKind === 'animation') return true;
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('data:image/gif') || trimmed.startsWith('data:image/apng')) {
    return true;
  }
  return /\.(gif|apng)(\?|#|$)/i.test(trimmed);
}

export function computeVideoPlaybackTargetTime(
  localObjTimeSec: number,
  naturalDurationSec: number,
  loop = true
): number {
  const elapsed = Math.max(0, Number.isFinite(localObjTimeSec) ? localObjTimeSec : 0);
  if (!Number.isFinite(naturalDurationSec) || naturalDurationSec <= 0) {
    return 0;
  }
  if (loop) {
    return elapsed % naturalDurationSec;
  }
  return Math.min(elapsed, Math.max(0, naturalDurationSec - 0.02));
}

export function computeDefaultUploadedMediaDimensions(
  naturalWidth: number,
  naturalHeight: number,
  kind: UploadedMediaKind
): { width: number; height: number } {
  if (kind === 'video') {
    const safeW = Number.isFinite(naturalWidth) && naturalWidth > 0 ? naturalWidth : 320;
    const safeH = Number.isFinite(naturalHeight) && naturalHeight > 0 ? naturalHeight : 180;
    const aspect = safeW / Math.max(1, safeH);
    const width = Math.min(380, Math.max(160, Math.round(230 * aspect)));
    const height = Math.min(300, Math.max(100, Math.round(width / Math.max(0.25, aspect))));
    return { width, height };
  }
  const safeW = Number.isFinite(naturalWidth) && naturalWidth > 0 ? naturalWidth : 180;
  const safeH = Number.isFinite(naturalHeight) && naturalHeight > 0 ? naturalHeight : 180;
  const aspect = safeW / Math.max(1, safeH);
  const width = Math.min(280, Math.max(130, Math.round(190 * aspect)));
  const height = Math.min(280, Math.max(90, Math.round(width / Math.max(0.25, aspect))));
  return { width, height };
}
