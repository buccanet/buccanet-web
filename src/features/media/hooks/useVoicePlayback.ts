import { useSyncExternalStore } from 'react';

/**
 * The one voice message playing in the page, which keeps playing when the person leaves its room. When it ends,
 * the next voice message shown after it in the conversation plays.
 */

export interface Playback {
  attachmentId: string;
  /** Who sent it, for the small player outside the conversation. */
  author: string;
  playing: boolean;
  /** Where it stands, in ms, and its length. */
  positionMs: number;
  durationMs: number;
  rate: number;
}

const RATES = [1, 1.5, 2];

const audio = typeof Audio === 'undefined' ? null : new Audio();
const listeners = new Set<() => void>();
let state: Playback | null = null;
/** The players shown in the page, by attachment id, which the end of one uses to start the next. */
const starters = new Map<string, () => void>();

const publish = (next: Playback | null) => {
  state = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The voice player shown after this one in the conversation, by their order in the page. */
const nextAfter = (attachmentId: string): (() => void) | undefined => {
  const players = [...document.querySelectorAll<HTMLElement>('[data-voice-id]')];
  const shown = players.map((element) => element.dataset.voiceId);
  const after = shown.slice(shown.indexOf(attachmentId) + 1).find((id) => id && starters.has(id));
  return after ? starters.get(after) : undefined;
};

if (audio) {
  audio.ontimeupdate = () => state && publish({ ...state, positionMs: audio.currentTime * 1000 });
  audio.onpause = () => state && publish({ ...state, playing: false });
  audio.onplay = () => state && publish({ ...state, playing: true });
  audio.onended = () => {
    const ended = state?.attachmentId;
    publish(null);
    if (ended) {
      nextAfter(ended)?.();
    }
  };
}

/** A voice message to play: whose it is, where its bytes are and how long it lasts. */
interface VoiceSource {
  attachmentId: string;
  author: string;
  url: string;
  durationMs: number;
}

export const playVoice = (voice: VoiceSource) => {
  if (!audio) {
    return;
  }
  if (state?.attachmentId !== voice.attachmentId) {
    audio.src = voice.url;
    publish({ ...voice, playing: true, positionMs: 0, rate: state?.rate ?? 1 });
    audio.playbackRate = state?.rate ?? 1;
  }
  void audio.play();
};

export const pauseVoice = () => audio?.pause();

export const resumeVoice = () => void audio?.play();

export const seekVoice = (ms: number) => {
  if (audio) {
    audio.currentTime = ms / 1000;
  }
};

/** Cycles the speed through 1x, 1.5x and 2x. */
export const cycleRate = () => {
  if (!audio || !state) {
    return;
  }
  const rate = RATES[(RATES.indexOf(state.rate) + 1) % RATES.length] ?? 1;
  audio.playbackRate = rate;
  publish({ ...state, rate });
};

export const stopVoice = () => {
  audio?.pause();
  publish(null);
};

/** Lets the end of another voice message start this one. */
export const registerVoice = (attachmentId: string, start: () => void): (() => void) => {
  starters.set(attachmentId, start);
  return () => starters.delete(attachmentId);
};

export const usePlayback = (): Playback | null => useSyncExternalStore(subscribe, () => state);
