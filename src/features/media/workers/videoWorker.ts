/// <reference lib="webworker" />
/**
 * Encodes a video again off the main thread, to H.264 and AAC in MP4, at the bit rates that keep it within what
 * a message carries. Decoding, encoding and muxing run in this worker through the browser's WebCodecs.
 */

import { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output } from 'mediabunny';

import type { VideoJob, VideoReply } from '../utils/videoJob';

const AUDIO_BPS = 96_000;
/** A share of the room left for the container and the bit rate's swings. */
const MARGIN = 0.9;

const reply = (message: VideoReply, transfer: Transferable[] = []) => self.postMessage(message, transfer);

const transcode = async ({ source, maxBytes }: VideoJob) => {
  const input = new Input({ source: new BlobSource(source), formats: ALL_FORMATS });
  const seconds = Math.max(1, await input.computeDuration());
  const videoBps = Math.max(200_000, Math.floor((maxBytes * 8 * MARGIN) / seconds) - AUDIO_BPS);
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const conversion = await Conversion.init({
    input, output,
    video: { codec: 'avc', bitrate: videoBps, forceTranscode: true },
    audio: { codec: 'aac', bitrate: AUDIO_BPS },
  });
  conversion.onProgress = (share) => reply({ progress: share });
  await conversion.execute();
  const buffer = target.buffer;
  if (!buffer) {
    throw new Error('empty');
  }
  reply({ bytes: new Uint8Array(buffer) }, [buffer]);
};

self.onmessage = (event: MessageEvent<VideoJob>) => {
  transcode(event.data).catch((error: unknown) =>
    reply({ error: error instanceof Error ? error.message : String(error) }));
};
