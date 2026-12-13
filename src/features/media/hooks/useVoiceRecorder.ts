import { useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';

import { setRecording } from '@/features/chat/actions';
import type { AttachmentDraft } from '@/sdk/messageTypes';
import { useSession } from '@/sdk/useBuccanet';

import { mediaStrings as t } from '../constants/mediaStrings';
import { dropVoiceDraft, keepVoiceDraft, readVoiceDraft } from '../utils/voiceDrafts';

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
  /** Every level sampled so far, which outlives the component that shows them. */
  levels: number[];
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

/**
 * How the microphone can be taken away mid recording: `muted` while the system or another app holds it, such as a
 * phone call, or while the audio session is interrupted; `ended` when it is gone for good, unplugged or refused.
 */
export type Interruption = 'muted' | 'ended';

/** Calls `onInterrupted` when the system takes the microphone or the audio session away. */
const watchInterruptions = (stream: MediaStream, audio: AudioContext, onInterrupted: (kind: Interruption) => void) => {
  stream.getAudioTracks().forEach((track) => {
    track.addEventListener('mute', () => onInterrupted('muted'));
    track.addEventListener('ended', () => onInterrupted('ended'));
  });
  // Safari moves the context to `interrupted` during a call; the type knows only the standard states.
  audio.addEventListener('statechange', () => {
    if ((audio.state as string) === 'interrupted') {
      onInterrupted('muted');
    }
  });
};

const start = async (
  onLevel: (level: number) => void, onInterrupted: (kind: Interruption) => void,
): Promise<Recording> => {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const audio = new AudioContext();
  watchInterruptions(stream, audio, onInterrupted);
  const analyser = audio.createAnalyser();
  analyser.fftSize = 512;
  audio.createMediaStreamSource(stream).connect(analyser);
  const buffer = new Uint8Array(analyser.fftSize);
  const recorder = new MediaRecorder(stream, { mimeType: TYPES.find((type) => MediaRecorder.isTypeSupported(type)) });
  const parts: Blob[] = [];
  recorder.ondataavailable = (event) => parts.push(event.data);
  recorder.start(250);
  const levels: number[] = [];
  const sample = () => {
    if (recorder.state === 'recording') {
      levels.push(levelOf(analyser, buffer));
      onLevel(levels.at(-1) ?? 0);
    }
  };
  const timer = window.setInterval(sample, SAMPLE_MS);
  return { recorder, stream, audio, parts, timer, levels };
};

/** What a stopped recording leaves: its sound and the levels sampled while it ran. */
interface Taken {
  blob: Blob;
  levels: number[];
}

const finish = (recording: Recording): Promise<Taken> => new Promise((resolve) => {
  window.clearInterval(recording.timer);
  recording.recorder.onstop = () => {
    recording.stream.getTracks().forEach((track) => track.stop());
    void recording.audio.close();
    resolve({ blob: new Blob(recording.parts, { type: recording.recorder.mimeType }), levels: recording.levels });
  };
  recording.recorder.stop();
});

/** The draft of a recording, or null when nothing was recorded. */
const voiceDraft = async (taken: Taken | null): Promise<AttachmentDraft | null> => {
  if (!taken || taken.levels.length === 0) {
    return null;
  }
  const { blob, levels } = taken;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return { kind: 'voice', mime: blob.type, bytes, durationMs: levels.length * SAMPLE_MS, waveform: squeeze(levels) };
};

/** What took the microphone, if anything: the recording pauses at once, and a microphone gone stays gone. */
const useInterruptions = (
  recording: RefObject<Promise<Recording | null> | null>, setPhase: Dispatch<SetStateAction<RecorderPhase>>,
) => {
  const [interrupted, setInterrupted] = useState<Interruption | null>(null);
  const onInterrupted = (kind: Interruption) => {
    void recording.current?.then((held) => held?.recorder.state === 'recording' && held.recorder.pause());
    setPhase((current) => (current === 'recording' || current === 'locked' ? 'paused' : current));
    setInterrupted((held) => (held === 'ended' ? held : kind));
  };
  return { interrupted, setInterrupted, onInterrupted };
};

/**
 * The live recording: its phase, its levels as they come, and the controls that start, hold and end it. When the
 * system takes the microphone, the recording pauses and says so, so no silent time counts as recorded; once the
 * microphone is gone for good it cannot resume, and what was recorded before stays to review or send.
 */
const useLiveRecording = () => {
  const [phase, setPhase] = useState<RecorderPhase>('idle');
  const [levels, setLevels] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  /** The recording, or its start while the browser opens the microphone, which a stop then waits for. */
  const recording = useRef<Promise<Recording | null> | null>(null);
  const { interrupted, setInterrupted, onInterrupted } = useInterruptions(recording, setPhase);
  const begin = async () => {
    setError(null);
    setInterrupted(null);
    setLevels([]);
    setPhase('recording');
    recording.current = start((level) => setLevels((held) => [...held, level]), onInterrupted).catch(() => {
      setPhase('idle');
      setError(t.micDenied);
      return null;
    });
    await recording.current;
  };
  const stop = async (): Promise<Taken | null> => {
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
    setInterrupted(null);
    setPhase('locked');
  };
  /** Back at rest, with no interruption to tell. */
  const rest = () => {
    setInterrupted(null);
    setPhase('idle');
  };
  return { phase, setPhase, levels, setLevels, error, interrupted, rest, begin, stop, pause, resume };
};

type LiveRecording = ReturnType<typeof useLiveRecording>;

/** Tells the room while the microphone records, and that it stopped once paused, reviewed, sent or left. */
const useRecordingSignal = (roomId: string, active: boolean) => {
  const session = useSession();
  useEffect(() => {
    if (!active) {
      return undefined;
    }
    void setRecording(session, roomId, true);
    return () => void setRecording(session, roomId, false);
  }, [session, roomId, active]);
};

/**
 * A recording the person left in a room comes back for review when the room opens again; leaving the room while
 * recording keeps what was recorded so far, until it is sent or discarded.
 */
const useKeptDraft = (roomId: string, live: LiveRecording, showReview: (blob: Blob) => void) => {
  const latest = useRef(live);
  useEffect(() => {
    latest.current = live;
  });
  useEffect(() => {
    let current = true;
    void readVoiceDraft(roomId).then((kept) => {
      if (current && kept && latest.current.phase === 'idle') {
        latest.current.setLevels(kept.levels);
        showReview(kept.blob);
      }
    });
    return () => {
      current = false;
      const { phase, stop } = latest.current;
      if (phase === 'recording' || phase === 'locked' || phase === 'paused') {
        void stop().then((taken) => taken && keepVoiceDraft(roomId, taken));
      }
    };
    // Reading and keeping happen once per room the composer shows.
  }, [roomId]);
};

/**
 * Records a voice message: the microphone is asked for on the first hold, the level shows live, and the recording
 * can be locked, paused, resumed, reviewed, cancelled or turned into a draft.
 */
export const useVoiceRecorder = (roomId: string) => {
  const live = useLiveRecording();
  const { phase, setPhase, levels, error, interrupted, rest, begin, stop, pause, resume } = live;
  const [review, setReview] = useState<{ blob: Blob; url: string } | null>(null);
  const showReview = (blob: Blob) => {
    setReview({ blob, url: URL.createObjectURL(blob) });
    setPhase('review');
  };
  useKeptDraft(roomId, live, showReview);
  useRecordingSignal(roomId, phase === 'recording' || phase === 'locked');
  const cancel = () => {
    void stop();
    void dropVoiceDraft(roomId);
    if (review) {
      URL.revokeObjectURL(review.url);
    }
    setReview(null);
    rest();
  };
  const toReview = async () => {
    const taken = await stop();
    if (taken) {
      showReview(taken.blob);
      void keepVoiceDraft(roomId, taken);
    }
  };
  /** The draft of what was recorded, from the review or by stopping now. */
  const draft = async (): Promise<AttachmentDraft | null> => {
    const taken = review ? { blob: review.blob, levels } : await stop();
    rest();
    setReview(null);
    void dropVoiceDraft(roomId);
    return voiceDraft(taken);
  };
  return {
    phase, levels, error, interrupted, review, elapsedMs: levels.length * SAMPLE_MS,
    begin, cancel, lock: () => setPhase('locked'), pause, resume, toReview, draft,
  };
};

export type VoiceRecorder = ReturnType<typeof useVoiceRecorder>;
