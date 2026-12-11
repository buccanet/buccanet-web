/// <reference lib="webworker" />
/**
 * Prepares a photo off the main thread: turned, cropped, drawn on, scaled to its longest side and compressed to
 * JPEG, with a thumbnail of 8 KB at most.
 */

import type { ImageJob, ImageResult, Stroke } from '../utils/imageJob';

const THUMB_MAX_BYTES = 8 * 1024;
const THUMB_SIDES = [96, 72, 56, 40];
const THUMB_QUALITIES = [0.6, 0.45, 0.3];

const scaled = (width: number, height: number, longest: number) => {
  const ratio = Math.min(1, longest / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) };
};

const drawStroke = (context: OffscreenCanvasRenderingContext2D, stroke: Stroke, width: number, height: number) => {
  context.strokeStyle = stroke.color;
  context.lineWidth = stroke.width * width;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  stroke.points.forEach((point, index) => {
    const at = [point.x * width, point.y * height] as const;
    if (index === 0) {
      context.moveTo(...at);
    } else {
      context.lineTo(...at);
    }
  });
  context.stroke();
};

/** The edited picture at full size: the crop of the turned image, with the drawing over it. */
const edited = (bitmap: ImageBitmap, job: ImageJob): OffscreenCanvas => {
  const turned = job.rotation % 180 !== 0;
  const fullWidth = turned ? bitmap.height : bitmap.width;
  const fullHeight = turned ? bitmap.width : bitmap.height;
  const full = new OffscreenCanvas(fullWidth, fullHeight);
  const context = full.getContext('2d') as OffscreenCanvasRenderingContext2D;
  context.translate(fullWidth / 2, fullHeight / 2);
  context.rotate((job.rotation * Math.PI) / 180);
  context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  context.setTransform(1, 0, 0, 1, 0, 0);
  job.strokes.forEach((stroke) => drawStroke(context, stroke, fullWidth, fullHeight));
  const crop = job.crop ?? { x: 0, y: 0, width: 1, height: 1 };
  const out = new OffscreenCanvas(Math.round(crop.width * fullWidth), Math.round(crop.height * fullHeight));
  out.getContext('2d')?.drawImage(full, -crop.x * fullWidth, -crop.y * fullHeight);
  return out;
};

const shrink = async (source: OffscreenCanvas, longest: number, quality: number) => {
  const size = scaled(source.width, source.height, longest);
  const canvas = new OffscreenCanvas(size.width, size.height);
  const context = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, size.width, size.height);
  context.drawImage(source, 0, 0, size.width, size.height);
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
  return { bytes: new Uint8Array(await blob.arrayBuffer()), ...size };
};

/** The largest thumbnail that stays within 8 KB. */
const thumbnail = async (source: OffscreenCanvas): Promise<Uint8Array<ArrayBuffer>> => {
  for (const side of THUMB_SIDES) {
    for (const quality of THUMB_QUALITIES) {
      const { bytes } = await shrink(source, side, quality);
      if (bytes.length <= THUMB_MAX_BYTES) {
        return bytes;
      }
    }
  }
  return new Uint8Array();
};

self.onmessage = async (event: MessageEvent<ImageJob>) => {
  const job = event.data;
  try {
    const bitmap = await createImageBitmap(job.source);
    const picture = edited(bitmap, job);
    const full = await shrink(picture, job.longest, job.quality);
    const result: ImageResult = { ...full, thumbnail: await thumbnail(picture) };
    self.postMessage(result, [result.bytes.buffer, result.thumbnail.buffer]);
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
};
