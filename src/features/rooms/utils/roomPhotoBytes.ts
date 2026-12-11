/** A picture turned into a room photo: cropped to a centred square and compressed under 64 KB. */

import { runImageJob } from '@/features/media/utils/imageJob';

const MAX_BYTES = 64 * 1024;
const STEPS = [{ longest: 512, quality: 0.82 }, { longest: 384, quality: 0.72 }, { longest: 256, quality: 0.62 }];

const centredSquare = (width: number, height: number) => {
  const side = Math.min(width, height);
  return { x: (width - side) / 2 / width, y: (height - side) / 2 / height, width: side / width, height: side / height };
};

/** The JPEG bytes of the photo, or null when no step makes it small enough. */
export const roomPhotoBytes = async (file: File): Promise<Uint8Array | null> => {
  const bitmap = await createImageBitmap(file);
  const crop = centredSquare(bitmap.width, bitmap.height);
  bitmap.close();
  for (const step of STEPS) {
    const { bytes } = await runImageJob({ source: file, rotation: 0, crop, strokes: [], ...step });
    if (bytes.length <= MAX_BYTES) {
      return bytes;
    }
  }
  return null;
};
