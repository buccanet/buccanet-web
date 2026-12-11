import { useEffect, useRef, useState } from 'react';

import type { AttachmentDraft } from '@/sdk/messageTypes';

import { mediaStrings as t } from '../constants/mediaStrings';

/** How often the live waveform takes the microphone's level. */
const SAMPLE_MS = 100;
/** The points a voice message's waveform keeps. */
const WAVE_POINTS = 64;
const TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'];

export type RecorderPhase = 'idle' | 'recording' | 'locked' | 'paused' | 'review';

interface Recording {
  recorder: MediaRecorder;
  stream: MediaStream;
  audio: AudioContext;
  parts: Blob[];
  timer: number;
}

/** The recording's loudness, squeezed or stretched to 64 levels from 0 to 255. */
export const squeeze = (levels: number[]): Uint8Array => {
  if (levels.length === 0) {
    return new Uint8Array();
  }
  return Uint8Array.from({ length: WAVE_POINTS }, (_, index) => {
    const from = Math.floor((index * levels.length) / WAVE_POINTS);
    const to = Math.max(from + 1, Math.floor(((index + 1) * levels.length) / WAVE_POINTS));
    const slice = levels.slice(from, to);
    return Math.round(Math.min(255, Math.max(...slice) * 255));
  });
};

/** The loudness of the microphone now, from 0 to 1. */
const levelOf = (analyser: AnalyserNode, buffer: Uint8Array<ArrayBuffer>): number => {
  analyser.getByteTimeDomainData(buffer);
  const peak = buffer.reduce((most, value) => Math.max(most, Math.abs(value - 128)), 0);
  return Math.min(1, (peak / 128) * 1.6);
};

const start = async (onLevel: (level: number) => void): Promise<Recording> => {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const audio = new AudioContext();
  const analyser = audio.createAnalyser();
  analyser.fftSize = 512;
  audio.createMediaStreamSource(stream).connect(analyser);
  const buffer = new Uint8Array(analyser.fftSize);
  const recorder = new MediaRecorder(stream, { mimeType: TYPES.find((type) => MediaRecorder.isTypeSupported(type)) });
  const parts: Blob[] = [];
  recorder.ondataavailable = (event) => parts.push(event.data);
  recorder.start(250);
  const sample = () => recorder.state === 'recording' && onLevel(levelOf(analyser, buffer));
  const timer = window.setInterval(sample, SAMPLE_MS);
  return { recorder, stream, audio, parts, timer };
};

const finish = (recording: Recording): Promise<Blob> => new Promise((resolve) => {
  window.clearInterval(recording.timer);
  recording.recorder.onstop = () => {
    recording.stream.getTracks().forEach((track) => track.stop());
    void recording.audio.close();
    resolve(new Blob(recording.parts, { type: recording.recorder.mimeType }));
  };
  recording.recorder.stop();
});

/** The draft of a recording, or null when nothing was recorded. */
const voiceDraft = async (blob: Blob | null, levels: number[]): Promise<AttachmentDraft | null> => {
  if (!blob || levels.length === 0) {
    return null;
  }
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return { kind: 'voice', mime: blob.type, bytes, durationMs: levels.length * SAMPLE_MS, waveform: squeeze(levels) };
};

/** The live recording: its phase, its levels as they come, and the controls that start, hold and end it. */
const useLiveRecording = () => {
  const [phase, setPhase] = useState<RecorderPhase>('idle');
  const [levels, setLevels] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  /** The recording, or its start while the browser opens the microphone, which a stop then waits for. */
  const recording = useRef<Promise<Recording | null> | null>(null);
  useEffect(() => () => {
    void recording.current?.then((held) => held && finish(held));
  }, []);
  const begin = async () => {
    setError(null);
    setLevels([]);
    setPhase('recording');
    recording.current = start((level) => setLevels((held) => [...held, level])).catch(() => {
      setPhase('idle');
      setError(t.micDenied);
      return null;
    });
    await recording.current;
  };
  const stop = async (): Promise<Blob | null> => {
    const held = await recording.current;
    recording.current = null;
    return held ? finish(held) : null;
  };
  const pause = () => {
    void recording.current?.then((held) => held?.recorder.pause());
    setPhase('paused');
  };
  const resume = () => {
    void recording.current?.then((held) => held?.recorder.resume());
    setPhase('locked');
  };
  return { phase, setPhase, levels, error, begin, stop, pause, resume };
};

/**
 * Records a voice message: the microphone is asked for on the first hold, the level shows live, and the recording
 * can be locked, paused, resumed, reviewed, cancelled or turned into a draft.
 */
export const useVoiceRecorder = () => {
  const { phase, setPhase, levels, error, begin, stop, pause, resume } = useLiveRecording();
  const [review, setReview] = useState<{ blob: Blob; url: string } | null>(null);
  const cancel = () => {
    void stop();
    if (review) {
      URL.revokeObjectURL(review.url);
    }
    setReview(null);
    setPhase('idle');
  };
  const toReview = async () => {
    const blob = await stop();
    if (blob) {
      setReview({ blob, url: URL.createObjectURL(blob) });
      setPhase('review');
    }
  };
  /** The draft of what was recorded, from the review or by stopping now. */
  const draft = async (): Promise<AttachmentDraft | null> => {
    const blob = review?.blob ?? (await stop());
    setPhase('idle');
    setReview(null);
    return voiceDraft(blob, levels);
  };
  return {
    phase, levels, error, review, elapsedMs: levels.length * SAMPLE_MS,
    begin, cancel, lock: () => setPhase('locked'), pause, resume, toReview, draft,
  };
};

export type VoiceRecorder = ReturnType<typeof useVoiceRecorder>;
