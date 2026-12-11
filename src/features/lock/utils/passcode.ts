/**
 * The app passcode that opens locked rooms on the web, which has no platform unlock of its own. Only a salted
 * PBKDF2 hash stays in this browser; the passcode itself is never kept.
 */

const KEY = 'buccanet-room-passcode';
const ROUNDS = 310_000;

interface Stored {
  salt: string;
  hash: string;
}

const hex = (bytes: ArrayBuffer | Uint8Array): string =>
  [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');

const fromHex = (text: string): Uint8Array<ArrayBuffer> =>
  new Uint8Array((text.match(/../g) ?? []).map((pair) => parseInt(pair, 16)));

const derive = async (passcode: string, salt: Uint8Array<ArrayBuffer>): Promise<string> => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(passcode), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, key, 256);
  return hex(bits);
};

const stored = (): Stored | null => {
  const raw = localStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as Stored) : null;
};

export const hasPasscode = (): boolean => stored() !== null;

export const setPasscode = async (passcode: string): Promise<void> => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  localStorage.setItem(KEY, JSON.stringify({ salt: hex(salt), hash: await derive(passcode, salt) }));
};

export const checkPasscode = async (passcode: string): Promise<boolean> => {
  const held = stored();
  return held !== null && (await derive(passcode, fromHex(held.salt))) === held.hash;
};

/** The shortest passcode taken. */
export const PASSCODE_MIN = 4;
