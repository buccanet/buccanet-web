/** A message in a few words on one line, for the room list, search results and the starred messages. */

import type { AttachmentKind, ChatMessage } from '@/sdk/types';

import { messageStrings } from '../constants/messageStrings';
import { systemText } from './systemText';

/** A text on one line, as a list row shows it. */
export const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim();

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
