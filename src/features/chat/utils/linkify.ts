/**
 * Finds the web addresses, email addresses and phone numbers in a message so they show as links. Punctuation that
 * closes a sentence stays out of the link, and a closing bracket stays in only when the link opened one.
 */

export type TextPart =
  | { kind: 'text'; text: string }
  | { kind: 'link'; text: string; href: string };

const URL_PATTERN = String.raw`(?:https?:\/\/|www\.)[^\s<>"]+`;
const EMAIL_PATTERN = String.raw`[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}`;
/** An international number, or a number of at least eight digits written in groups. */
const PHONE_PATTERN = String.raw`\+\d[\d .()-]{6,}\d|\b\d{2}(?:[ .-]?\d{2}){3,4}\b`;

const LINKS = new RegExp(`(${URL_PATTERN})|(${EMAIL_PATTERN})|(${PHONE_PATTERN})`, 'gu');

/** Characters that end a sentence more often than an address. */
const TRAILING = /[.,;:!?'"’”»]+$/u;

const count = (text: string, char: string): number => text.split(char).length - 1;

/** A web address without the punctuation after it, and without a closing bracket it never opened. */
export const trimAddress = (raw: string): string => {
  let address = raw.replace(TRAILING, '');
  while (address.endsWith(')') && count(address, ')') > count(address, '(')) {
    address = address.slice(0, -1).replace(TRAILING, '');
  }
  return address;
};

const hrefOf = (match: RegExpExecArray, text: string): string => {
  if (match[1]) {
    return text.startsWith('www.') ? `https://${text}` : text;
  }
  if (match[2]) {
    return `mailto:${text}`;
  }
  return `tel:${text.replace(/[^\d+]/g, '')}`;
};

/** The message cut into plain text and links, in order. */
export const linkify = (message: string): TextPart[] => {
  const parts: TextPart[] = [];
  let from = 0;
  for (const match of message.matchAll(LINKS)) {
    const text = match[1] ? trimAddress(match[0]) : match[0];
    const at = match.index;
    if (at > from) {
      parts.push({ kind: 'text', text: message.slice(from, at) });
    }
    parts.push({ kind: 'link', text, href: hrefOf(match as RegExpExecArray, text) });
    from = at + text.length;
  }
  if (from < message.length) {
    parts.push({ kind: 'text', text: message.slice(from) });
  }
  return parts;
};
