/**
 * The emoji the person used, first by a mix of how often and how lately: each use counts for less as days pass,
 * halving every three days. Kept in this browser, the exact emoji kept, so a chosen skin tone stays.
 */

const KEY = 'buccanet-recent-emoji';
const HALF_LIFE_MS = 3 * 86_400_000;
const KEPT = 28;

interface Use {
  score: number;
  at: number;
}

const read = (): Record<string, Use> => JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, Use>;

/** A use's weight now, from its score when last used and the time since. */
const weightOf = (use: Use, now: number): number => use.score * 0.5 ** ((now - use.at) / HALF_LIFE_MS);

/** The emoji used most and lately, best first. */
export const recentEmoji = (now = Date.now()): string[] =>
  Object.entries(read()).sort(([, a], [, b]) => weightOf(b, now) - weightOf(a, now)).map(([emoji]) => emoji);

/** Counts one use of an emoji, and keeps the best ones only. */
export const countEmojiUse = (emoji: string, now = Date.now()): void => {
  const uses = read();
  const held = uses[emoji];
  uses[emoji] = { score: (held ? weightOf(held, now) : 0) + 1, at: now };
  const kept = Object.entries(uses).sort(([, a], [, b]) => weightOf(b, now) - weightOf(a, now)).slice(0, KEPT);
  localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(kept)));
};
