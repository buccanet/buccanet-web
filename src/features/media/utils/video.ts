/**
 * Videos on the web: their size, length and first frame read through a video element, and a transcode to H.264
 * through the browser's own encoder when a video exceeds what a message carries.
 */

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

const H264 = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4'];

/** The H.264 recording type this browser's encoder offers, if any. */
export const h264Type = (): string | undefined =>
  typeof MediaRecorder === 'undefined' ? undefined : H264.find((type) => MediaRecorder.isTypeSupported(type));

/** The video's picture and sound as one stream, the sound routed to the stream only so nothing plays aloud. */
const streamOf = (video: HTMLVideoElement): MediaStream => {
  const audio = new AudioContext();
  const out = audio.createMediaStreamDestination();
  audio.createMediaElementSource(video).connect(out);
  const picture = (video as HTMLVideoElement & { captureStream: () => MediaStream }).captureStream();
  return new MediaStream([...picture.getVideoTracks(), ...out.stream.getAudioTracks()]);
};

/**
 * Re-encodes a video to H.264 at the bit rate that keeps it within 16 MB, in real time as the video plays unseen.
 * Reports how far it got from 0 to 1.
 */
export const transcodeVideo = async (blob: Blob, onProgress: (share: number) => void): Promise<Blob> => {
  const type = h264Type();
  if (!type) {
    throw new Error('h264');
  }
  const video = await videoOf(blob);
  video.muted = false;
  const bitsPerSecond = Math.floor((MAX_BYTES * 8 * 0.9) / Math.max(1, video.duration));
  const recorder = new MediaRecorder(streamOf(video), { mimeType: type, bitsPerSecond });
  const parts: Blob[] = [];
  recorder.ondataavailable = (event) => parts.push(event.data);
  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(parts, { type: 'video/mp4' }));
  });
  video.ontimeupdate = () => onProgress(video.currentTime / video.duration);
  video.onended = () => recorder.stop();
  recorder.start(1000);
  await video.play();
  const result = await done;
  URL.revokeObjectURL(video.src);
  return result;
};
