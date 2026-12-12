/**
 * Object URLs of decoded attachments, kept within a memory budget: the least recently shown go first and their
 * URLs are revoked. The bytes stay in the media store, from which a URL is made again when needed.
 */

/** The bytes the page keeps as object URLs at most. */
const BUDGET_BYTES = 96 * 1024 * 1024;

const entries = new Map<string, { url: string; size: number }>();
let held = 0;

/** The URL kept under a key, which then counts as shown last. */
export const cachedUrl = (key: string): string | undefined => {
  const entry = entries.get(key);
  if (entry) {
    entries.delete(key);
    entries.set(key, entry);
  }
  return entry?.url;
};

/** Keeps a new URL of `size` bytes, revoking the least recently shown ones past the budget. */
export const keepUrl = (key: string, blob: Blob): string => {
  const url = URL.createObjectURL(blob);
  entries.set(key, { url, size: blob.size });
  held += blob.size;
  for (const [oldest, entry] of entries) {
    if (held <= BUDGET_BYTES || oldest === key) {
      break;
    }
    URL.revokeObjectURL(entry.url);
    entries.delete(oldest);
    held -= entry.size;
  }
  return url;
};
