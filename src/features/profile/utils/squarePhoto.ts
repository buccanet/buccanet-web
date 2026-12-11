/**
 * Turns an image the person picked into the photo the core takes: the centred square, 256 pixels
 * a side, as a JPEG of 64 KB at most. The quality steps down until the JPEG fits.
 */

import { formatCount } from '@/i18n/catalog';

import { profileStrings as s } from '../constants/strings';

const SIDE = 256;
/** The core's limit for a photo's image. */
const MAX_BYTES = 64 * 1024;
const QUALITIES = [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3];
/** JPEG has no transparency, so transparent pixels of a PNG or WebP land on white in the image itself. */
const MATTE = '#ffffff';

const openImage = (file: Blob): Promise<ImageBitmap> =>
  createImageBitmap(file).catch(() => {
    throw new Error(s.cannotOpen);
  });

const drawSquare = (image: ImageBitmap): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = SIDE;
  canvas.height = SIDE;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error(s.cannotDraw);
  }
  const side = Math.min(image.width, image.height);
  context.fillStyle = MATTE;
  context.fillRect(0, 0, SIDE, SIDE);
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIDE, SIDE);
  return canvas;
};

const jpegOf = (canvas: HTMLCanvasElement, quality: number): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error(s.cannotEncode))),
      'image/jpeg',
      quality,
    );
  });

export const squarePhoto = async (file: Blob): Promise<Uint8Array> => {
  const image = await openImage(file);
  const canvas = drawSquare(image);
  image.close();
  for (const quality of QUALITIES) {
    const jpeg = await jpegOf(canvas, quality);
    if (jpeg.size <= MAX_BYTES) {
      return new Uint8Array(await jpeg.arrayBuffer());
    }
  }
  throw new Error(s.tooLarge(formatCount(MAX_BYTES / 1024)));
};
