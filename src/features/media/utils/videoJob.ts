/** What the video worker takes and gives back, and the way to run one job in it. */

export interface VideoJob {
  source: Blob;
  maxBytes: number;
}

export type VideoReply = { progress: number } | { bytes: Uint8Array<ArrayBuffer> } | { error: string };

/** Encodes a video again in its own worker, reporting progress from 0 to 1. */
export const runVideoJob = (job: VideoJob, onProgress: (share: number) => void): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../workers/videoWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<VideoReply>) => {
      const reply = event.data;
      if ('progress' in reply) {
        onProgress(reply.progress);
        return;
      }
      worker.terminate();
      if ('error' in reply) {
        reject(new Error(reply.error));
      } else {
        resolve(new Blob([reply.bytes], { type: 'video/mp4' }));
      }
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message));
    };
    worker.postMessage(job);
  });
