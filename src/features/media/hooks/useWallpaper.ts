import { useSyncExternalStore } from 'react';

/** A room's look on this device: its background and the colour of the person's bubbles. */
export interface Wallpaper {
  background: string;
  bubble: string;
}

export const BACKGROUNDS = ['none', 'dusk', 'forest', 'dots', 'sand'] as const;
export const BUBBLES = ['default', 'sky', 'rose', 'violet', 'sand'] as const;

const DEFAULT: Wallpaper = { background: 'none', bubble: 'default' };
const keyOf = (roomId: string): string => `buccanet-wallpaper-${roomId}`;
const listeners = new Set<() => void>();
/** The parsed setting of each room read so far, so a snapshot stays the same object until it changes. */
const cache = new Map<string, Wallpaper>();

const read = (roomId: string): Wallpaper => {
  const held = cache.get(roomId);
  if (held) {
    return held;
  }
  const raw = localStorage.getItem(keyOf(roomId));
  const parsed = raw ? { ...DEFAULT, ...(JSON.parse(raw) as Partial<Wallpaper>) } : DEFAULT;
  cache.set(roomId, parsed);
  return parsed;
};

export const setWallpaper = (roomId: string, wallpaper: Wallpaper): void => {
  localStorage.setItem(keyOf(roomId), JSON.stringify(wallpaper));
  cache.set(roomId, wallpaper);
  listeners.forEach((listener) => listener());
};

/** The classes that draw a room's look over its conversation. */
export const wallpaperClass = (wallpaper: Wallpaper): string => [
  wallpaper.background === 'none' ? '' : `wall-${wallpaper.background}`,
  wallpaper.bubble === 'default' ? '' : `bubble-${wallpaper.bubble}`,
].join(' ');

export const useWallpaper = (roomId: string): Wallpaper => useSyncExternalStore(
  (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  () => read(roomId),
);
