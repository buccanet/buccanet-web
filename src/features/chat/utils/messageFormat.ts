/**
 * A message's text as the conversation draws it: `*bold*`, `_italic_`, `~strike~` and `` `code` ``, links, and the
 * members it names. The rules are the same on every platform. A marker opens after a space, a punctuation mark or
 * the start of a line and before a character that is not a space; it closes after such a character and before a
 * space, a punctuation mark or the end of the line. Code keeps its content as written, and links keep theirs, so a
 * marker inside an address never styles it.
 */

import { linkify } from './linkify';

export type Style = 'bold' | 'italic' | 'strike' | 'code';

export type FormatNode =
  | { kind: 'text'; text: string }
  | { kind: 'link'; text: string; href: string }
  | { kind: 'mention'; text: string; deviceId: string }
  | { kind: 'style'; style: Style; children: FormatNode[] };

/** A member the text names, as the message lists it. */
export interface NamedMember {
  deviceId: string;
  name: string;
}

const MARKERS: Record<string, Exclude<Style, 'code'>> = { '*': 'bold', _: 'italic', '~': 'strike' };

/** A span of one marker on one line, with the marker's boundaries; the opener sits in group 1's end. */
const styleSpan = (marker: string): RegExp => {
  const m = `[${marker}]`;
  return new RegExp(`(^|[\\s\\p{P}\\p{S}])${m}(?=\\S)((?:(?!${m})[^\\n])*?\\S)${m}(?=$|[\\s\\p{P}\\p{S}])`, 'gmu');
};

const SPANS = Object.keys(MARKERS).map((marker) => ({ marker, pattern: styleSpan(marker) }));

const CODE = /`([^`\n]+)`/g;

interface Found {
  start: number;
  end: number;
  style: Exclude<Style, 'code'>;
  inner: string;
}

/** The first styled span of a text, whichever marker opens it first. */
const firstSpan = (text: string): Found | null => {
  let best: Found | null = null;
  for (const { marker, pattern } of SPANS) {
    pattern.lastIndex = 0;
    const match = pattern.exec(text);
    if (!match) {
      continue;
    }
    const start = match.index + (match[1]?.length ?? 0);
    if (!best || start < best.start) {
      best = { start, end: match.index + match[0].length, style: MARKERS[marker] ?? 'bold', inner: match[2] ?? '' };
    }
  }
  return best;
};

/** Plain text with the names of the members it mentions as mentions. */
const withMentions = (text: string, named: readonly NamedMember[]): FormatNode[] => {
  const handles = named.filter((member) => member.name).map((member) => ({ ...member, handle: `@${member.name}` }));
  const nodes: FormatNode[] = [];
  let from = 0;
  let cursor = text.indexOf('@');
  while (cursor !== -1) {
    const found = handles.filter((member) => text.startsWith(member.handle, cursor))
      .sort((a, b) => b.handle.length - a.handle.length)[0];
    if (found) {
      if (cursor > from) {
        nodes.push({ kind: 'text', text: text.slice(from, cursor) });
      }
      nodes.push({ kind: 'mention', text: found.handle, deviceId: found.deviceId });
      from = cursor + found.handle.length;
    }
    cursor = text.indexOf('@', found ? from : cursor + 1);
  }
  if (from < text.length) {
    nodes.push({ kind: 'text', text: text.slice(from) });
  }
  return nodes;
};

/** Styled spans of a text without links or code, each span's content styled in turn. */
const styled = (text: string, named: readonly NamedMember[]): FormatNode[] => {
  const span = firstSpan(text);
  if (!span) {
    return withMentions(text, named);
  }
  return [
    ...withMentions(text.slice(0, span.start), named),
    { kind: 'style', style: span.style, children: styled(span.inner, named) },
    ...styled(text.slice(span.end), named),
  ];
};

/** Text outside code: its links as they are, the rest styled. */
const outsideCode = (text: string, named: readonly NamedMember[]): FormatNode[] =>
  linkify(text).flatMap((part): FormatNode[] =>
    (part.kind === 'link' ? [{ kind: 'link', text: part.text, href: part.href }] : styled(part.text, named)));

/** The nodes of a message's text, in order. */
export const formatMessage = (text: string, named: readonly NamedMember[] = []): FormatNode[] => {
  const nodes: FormatNode[] = [];
  let from = 0;
  for (const match of text.matchAll(CODE)) {
    nodes.push(...outsideCode(text.slice(from, match.index), named));
    nodes.push({ kind: 'style', style: 'code', children: [{ kind: 'text', text: match[1] ?? '' }] });
    from = match.index + match[0].length;
  }
  nodes.push(...outsideCode(text.slice(from), named));
  return nodes.filter((node) => node.kind !== 'text' || node.text !== '');
};

/** The text a node shows, its markers left out, as a copy of the message reads in plain text. */
export const plainText = (nodes: readonly FormatNode[]): string =>
  nodes.map((node) => (node.kind === 'style' ? plainText(node.children) : node.text)).join('');
