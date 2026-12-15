/**
 * The SDK's errors as the person reads them. The core names a failure by its code and leaves the words to the app,
 * so the client the page uses words the codes it knows once, at its edge, and keeps the code on the error.
 */

import { formatSize } from '@/i18n/units';

import { attachmentMaxBytes } from './pkg/buccanet.js';
import { sessionStrings } from './strings';

/** The words of each code the person should read in the app's language. */
const WORDS: Record<string, () => string> = {
  /** A device made admin a moment ago is still setting up its admin key. */
  admin_pending: () => sessionStrings.adminPending,
  /** An invite link past its seven days, or revoked by an admin. */
  invite_expired: () => sessionStrings.inviteExpired,
  /** A file over the largest attachment a message carries. */
  attachment_too_large: () => sessionStrings.attachmentTooLarge(formatSize(attachmentMaxBytes())),
};

/** The stable code the core gave a failure, which apps match instead of its words. */
export const errorCode = (cause: unknown): string | undefined => {
  const code = (cause as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : undefined;
};

const worded = (cause: unknown): unknown => {
  const code = errorCode(cause);
  const words = code ? WORDS[code]?.() : undefined;
  return words ? Object.assign(new Error(words), { code }) : cause;
};

/** The client with every failure of its calls worded for the person. */
export const withWordedErrors = <T extends object>(client: T): T =>
  new Proxy(client, {
    get: (target, key) => {
      const value: unknown = Reflect.get(target, key, target);
      if (typeof value !== 'function') {
        return value;
      }
      return (...args: unknown[]) => {
        const result: unknown = value.apply(target, args);
        return result instanceof Promise ? result.catch((cause: unknown) => Promise.reject(worded(cause))) : result;
      };
    },
  });
