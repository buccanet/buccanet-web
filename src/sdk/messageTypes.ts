/** Mirrors of the SDK's answers about one message, the person's search, and the attachments the app hands over. */

import type { AttachmentKind, ChatMessage, Contact, RoomInfo } from './types';

/** What the person may do on a message now. */
export interface MessageActions {
  reply: boolean;
  copy: boolean;
  react: boolean;
  forward: boolean;
  /** Forwarding waits until this device holds the message's attachments. */
  forwardNeedsDownload: boolean;
  edit: boolean;
  deleteForEveryone: boolean;
  pin: boolean;
  /** The message can be answered in a direct chat with its author, as in an announcement room. */
  replyPrivately: boolean;
}

/** One member's reaction to a message, for the details sheet. */
export interface ReactionDetail {
  emoji: string;
  deviceId: string;
  name: string;
  own: boolean;
}

/** How far one other member got with a message of this person. */
export interface Receipt {
  deviceId: string;
  name: string;
  received: boolean;
  read: boolean;
  /** When the member received it and read it, in ms since the epoch, once known. */
  receivedAtMs: number | null;
  readAtMs: number | null;
}

/** Where a text matched, in UTF-16 code units, end excluded. */
export interface TextRange {
  start: number;
  end: number;
}

export interface SearchHit {
  message: ChatMessage;
  ranges: TextRange[];
}

/** What a search across the device finds: rooms, contacts, then messages newest first. */
export interface SearchResults {
  rooms: RoomInfo[];
  contacts: Contact[];
  messages: SearchHit[];
}

/** One attachment the app prepared, as `queueMedia` takes it. */
export interface AttachmentDraft {
  kind: AttachmentKind;
  mime: string;
  name?: string;
  bytes: Uint8Array;
  width?: number;
  height?: number;
  durationMs?: number;
  /** Up to 64 levels of a voice message's loudness. */
  waveform?: Uint8Array;
  /** A JPEG of 8 KB at most. */
  thumbnail?: Uint8Array;
}
