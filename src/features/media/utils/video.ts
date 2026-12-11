/** Videos on the web: their size, length and first frame, read through a video element. */

import { runImageJob } from './imageJob';

/** The largest attachment a message carries. */
export const MAX_BYTES = 16 * 1024 * 1024;

export interface VideoFacts {
  width: number;
  height: number;
  durationMs: number;
  thumbnail: Uint8Array<ArrayBuffer>;
}

const loaded = (video: HTMLVideoElement, event: 'loadedmetadata' | 'seeked'): Promise<void> =>
  new Promise((resolve, reject) => {
    video.addEventListener(event, () => resolve(), { once: true });
    video.addEventListener('error', () => reject(new Error(video.error?.message ?? 'video')), { once: true });
  });

const videoOf = async (blob: Blob): Promise<HTMLVideoElement> => {
  const video = document.createElement('video');
  video.preload = 'auto';
  video.muted = true;
  video.playsInline = true;
  video.src = URL.createObjectURL(blob);
  await loaded(video, 'loadedmetadata');
  return video;
};

/** The video's dimensions, length and a thumbnail of an early frame. */
export const videoFacts = async (blob: Blob): Promise<VideoFacts> => {
  const video = await videoOf(blob);
  try {
    video.currentTime = Math.min(0.1, video.duration / 2 || 0);
    await loaded(video, 'seeked');
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    const frame = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((made) => (made ? resolve(made) : reject(new Error('frame'))), 'image/jpeg', 0.8));
    const job = { source: frame, rotation: 0, crop: null, strokes: [], longest: 96, quality: 0.6 };
    const { thumbnail } = await runImageJob(job);
    const durationMs = Math.round(video.duration * 1000);
    return { width: video.videoWidth, height: video.videoHeight, durationMs, thumbnail };
  } finally {
    URL.revokeObjectURL(video.src);
  }
};
