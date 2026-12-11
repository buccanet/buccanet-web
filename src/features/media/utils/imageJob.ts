/** What the image worker takes and gives back, and the way to run one job in it. */

/** A part of the picture, in fractions of its width and height after turning. */
export interface CropBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A line the person drew, in fractions of the turned picture, its width a fraction of the picture's width. */
export interface Stroke {
  color: string;
  width: number;
  points: { x: number; y: number }[];
}

export interface ImageJob {
  source: Blob;
  /** Quarter turns clockwise, in degrees: 0, 90, 180 or 270. */
  rotation: number;
  crop: CropBox | null;
  /** The person's drawing, laid over the turned picture. */
  strokes: Stroke[];
  longest: number;
  quality: number;
}

export interface ImageResult {
  bytes: Uint8Array<ArrayBuffer>;
  width: number;
  height: number;
  thumbnail: Uint8Array<ArrayBuffer>;
}

/** Runs one job in its own worker, which ends with it. */
export const runImageJob = (job: ImageJob): Promise<ImageResult> =>
  new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../workers/imageWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<ImageResult | { error: string }>) => {
      worker.terminate();
      if ('error' in event.data) {
        reject(new Error(event.data.error));
      } else {
        resolve(event.data);
      }
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message));
    };
    worker.postMessage(job);
  });
