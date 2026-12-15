/** A message in a few words on one line, for the room list, search results and the starred messages. */

import type { AttachmentKind, ChatMessage } from '@/sdk/types';

import { messageStrings } from '../constants/messageStrings';
import { systemText } from './systemText';

/** The most characters a gist keeps, which a list row and its accessible name read; longer texts end with `…`. */
const GIST_CHARS = 100;

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/**
 * A text's first line that holds anything, its spaces folded, cut after about 100 characters on a character
 * boundary with an ellipsis, so a row and its accessible name never carry the whole of a long message.
 */
export const oneLine = (text: string): string => {
  const line = (text.split('\n').find((part) => part.trim() !== '') ?? '').replace(/\s+/g, ' ').trim();
  const kept: string[] = [];
  for (const { segment } of graphemes.segment(line)) {
    if (kept.length === GIST_CHARS) {
      return `${kept.join('').trimEnd()}…`;
    }
    kept.push(segment);
  }
  return line;
};

const KIND_ICONS: Record<AttachmentKind, string> = { image: '📷', video: '🎥', voice: '🎤', audio: '🎵', file: '📄' };

const kindLabel = (kind: AttachmentKind): string => messageStrings.attachmentKinds[kind];

/** What a message's attachments are: the kind of the first, and how many when there are several. */
const attachmentsGist = (message: ChatMessage): string | null => {
  const [first, ...rest] = message.attachments ?? [];
  if (!first) {
    return null;
  }
  const label = rest.length > 0 ? messageStrings.attachmentCount(first.kind, rest.length + 1) : kindLabel(first.kind);
  return `${KIND_ICONS[first.kind]} ${message.text ? oneLine(message.text) : label}`;
};

/** A message in a few words; `me` is this device's id, whose own arrival reads as "You joined". */
export const messageGist = (message: ChatMessage, me: string): string => {
  if (message.deleted) {
    return messageStrings.deleted;
  }
  if (message.system) {
    return systemText(message.system, me);
  }
  if (message.poll) {
    return `📊 ${oneLine(message.poll.question)}`;
  }
  if (message.event) {
    return `📅 ${oneLine(message.event.info.title)}`;
  }
  return attachmentsGist(message) ?? oneLine(message.text);
};
