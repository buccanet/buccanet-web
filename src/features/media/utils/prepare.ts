/** Turns what the person picked into the drafts `queueMedia` takes: compressed, measured and with a thumbnail. */

import { formatSize } from '@/i18n/units';
import type { AttachmentDraft } from '@/sdk/messageTypes';
import { attachmentMaxBytes } from '@/sdk/session';
import type { AttachmentKind } from '@/sdk/types';

import { mediaStrings } from '../constants/mediaStrings';
import { runImageJob, type CropBox, type Stroke } from './imageJob';
import { videoFacts } from './video';
import { runVideoJob } from './videoJob';

/** A photo's longest side in pixels, and in HD. */
const LONGEST = 1600;
const LONGEST_HD = 3000;
const QUALITY = 0.8;

/** How the person changed a photo before sending it. */
export interface ImageEdits {
  rotation: number;
  crop: CropBox | null;
  strokes: Stroke[];
}

/** One item the person picked, waiting in the preview. */
export interface PickedItem {
  key: string;
  file: File;
  kind: AttachmentKind;
  /** An object URL of the file, for the preview. */
  url: string;
  /** The words sent with this item. */
  caption: string;
  edits: ImageEdits;
}

/** Image and video files show as such; sound files as audio; anything else as a file. */
export const kindOf = (file: File): AttachmentKind => {
  if (file.type.startsWith('image/') && file.type !== 'image/svg+xml') {
    return 'image';
  }
  if (file.type.startsWith('video/')) {
    return 'video';
  }
  return file.type.startsWith('audio/') ? 'audio' : 'file';
};

export const NO_EDITS: ImageEdits = { rotation: 0, crop: null, strokes: [] };

export const pickedOf = (file: File): PickedItem => ({
  key: crypto.randomUUID(), file, kind: kindOf(file), url: URL.createObjectURL(file), edits: NO_EDITS, caption: '',
});

const bytesOf = async (blob: Blob): Promise<Uint8Array> => new Uint8Array(await blob.arrayBuffer());

const prepareImage = async (item: PickedItem, hd: boolean): Promise<AttachmentDraft> => {
  const { rotation, crop, strokes } = item.edits;
  const image = await runImageJob({
    source: item.file, rotation, crop, strokes, longest: hd ? LONGEST_HD : LONGEST, quality: QUALITY,
  });
  const name = item.file.name.replace(/\.[^.]+$/, '.jpg');
  return { kind: 'image', mime: 'image/jpeg', name, ...image };
};

const prepareVideo = async (item: PickedItem, onProgress: (share: number) => void): Promise<AttachmentDraft> => {
  const facts = await videoFacts(item.file);
  const maxBytes = attachmentMaxBytes();
  const fits = item.file.size <= maxBytes;
  const blob = fits ? item.file : await runVideoJob({ source: item.file, maxBytes }, onProgress);
  if (blob.size > maxBytes) {
    throw new Error(mediaStrings.tooLarge(item.file.name, formatSize(attachmentMaxBytes())));
  }
  return {
    kind: 'video', mime: fits ? item.file.type || 'video/mp4' : 'video/mp4', name: item.file.name,
    bytes: await bytesOf(blob), ...facts,
  };
};

/** The draft of one picked item; a video longer than 16 MB is encoded again, which reports its progress. */
export const prepareDraft = async (
  item: PickedItem, hd: boolean, onProgress: (share: number) => void,
): Promise<AttachmentDraft> => {
  if (item.kind === 'image') {
    return prepareImage(item, hd);
  }
  if (item.kind === 'video') {
    return prepareVideo(item, onProgress);
  }
  if (item.file.size > attachmentMaxBytes()) {
    throw new Error(mediaStrings.tooLarge(item.file.name, formatSize(attachmentMaxBytes())));
  }
  return {
    kind: item.kind, mime: item.file.type || 'application/octet-stream', name: item.file.name,
    bytes: await bytesOf(item.file),
  };
};
