/**
 * The longest text a message carries, counted as the core counts it, in Unicode code points rather than UTF-16
 * units, so an emoji counts once and the field stops exactly where the core would refuse.
 */

/** How many characters a text holds, as the core counts them. */
export const charCount = (text: string): number => [...text].length;

/** Characters left within the limit at which the field starts showing its count. */
export const COUNTER_FROM = 500;

/** Whether the count shows: within its last characters before the limit. */
export const showsCount = (count: number, max: number): boolean => max - count <= COUNTER_FROM;

/**
 * Pastes `pasted` over the selection from `start` to `end`, cut so the text stays within `max`: the text that comes
 * out, the caret after the pasted part, and whether anything had to be cut.
 */
export const pasteWithin = (text: string, pasted: string, range: { start: number; end: number }, max: number) => {
  const before = text.slice(0, range.start);
  const after = text.slice(range.end);
  const room = Math.max(0, max - charCount(before) - charCount(after));
  const kept = [...pasted].slice(0, room).join('');
  return { text: before + kept + after, caret: before.length + kept.length, cut: kept.length < pasted.length };
};
