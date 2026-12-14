/** Mirrors of the Rust SDK types, as they cross the wasm boundary (camelCase JSON). */

import type { EventView, LinkPreview, PollView, SystemEvent } from './roomTypes';

export type DeviceKind = 'human' | 'agent';

export interface RoomPolicy {
  approval: boolean;
  maxMembers: number;
  /** Agent messages in a row before a person must speak. */
  agentBurst: number;
}

export interface MemberInfo {
  deviceId: string;
  name: string;
  kind: DeviceKind;
  admin: boolean;
  /** The person this device belongs to, once its card is known. */
  personId?: string | null;
  /** The id of the member's photo, the hex SHA-256 of its image. */
  photo?: string | null;
  /** The person silenced this member in the room: its messages notify nobody here. */
  silenced?: boolean;
  /** A device of this person: this one or another on its roster. */
  own?: boolean;
  /** The person checked this device by its safety number. */
  verified?: boolean;
  /** Another person with a mailbox, whom this device can invite into a new room. */
  invitable: boolean;
}

/** How often a room notifies the person; `mentions` only for messages that name the person, everyone, or answer it. */
export type NotificationLevel = 'every' | 'tenMinutes' | 'hourly' | 'off' | 'mentions';

/** What the room admins ask of every member, people and agents alike. */
export interface RoomRules {
  version: number;
  text: string;
}

export interface RoomInfo {
  roomId: string;
  title: string | null;
  policy: RoomPolicy;
  members: MemberInfo[];
  admin: boolean;
  lastSeq: number;
  rules: RoomRules | null;
  /** The room has a public listing: anyone can join it and read what is written there. */
  listed: boolean;
  /** The last seq the person read here, and the texts of others after it. */
  readSeq: number;
  unread: number;
  /** The other person, when the room is a direct chat. */
  peer?: string | null;
  /** The other person's name in a direct chat, known from its card before it joins. */
  peerName?: string | null;
  /** The other person deleted this direct chat: messages here no longer reach them, and a new chat starts afresh. */
  peerLeft?: boolean;
  /** The person's own devices room, kept out of the room list. */
  devices?: boolean;
  /** When the room last had a message, or was created or joined, in ms since the epoch; `rooms()` sorts by it. */
  lastActivityMs: number;
  /** The newest message, from the outbox first, for the room list's preview. */
  lastMessage?: ChatMessage | null;
  /** What the person started writing here and has not sent. */
  draft?: string | null;
  /** The message the draft answers, as this device knows it now. */
  draftReply?: Quote | null;
  /** The level the room notifies at: its own, or its category's default. */
  notifications: NotificationLevel;
  /** The person chose a level for this room; false, it follows the default of direct chats or groups. */
  notificationsChosen: boolean;
  /** The messages pinned for the room's members, oldest pin first. */
  pinned: Quote[];
  /** When the person pinned the room to the top of the list; `rooms()` lists pinned rooms first. */
  pinnedAtMs?: number | null;
  /** Out of the main list, in the archive. */
  archived: boolean;
  /** Marked unread by the person as a reminder; reading the room takes the mark off. */
  markedUnread: boolean;
  /** Behind this device's own unlock: the app hides its previews and its notifications' content. */
  locked: boolean;
  /** The ids of the person's lists the room belongs to. */
  lists: string[];
  /** What its admins say the room is for. */
  description?: string | null;
  /** The id of the room's photo; `roomPhoto` returns its image. */
  photo?: string | null;
  /** Only admins write. */
  adminsOnly: boolean;
  /** Seconds after which new messages disappear; 0 keeps them. */
  disappearingSecs: number;
  /** New members receive the latest messages. */
  shareHistory: boolean;
  /** This device may write here; when false the app says why in place of the composer. */
  mayWrite: boolean;
  /** Unread messages that name the person, name everyone or answer it. */
  unreadMentions: number;
  /** The first of them, to jump to. */
  firstUnreadMention?: string | null;
  /** A direct chat whose other person is not a contact: a calm warning shows, with Add and Block. */
  stranger: boolean;
}

/** A person shared in a message as a contact card. */
export interface SharedContact {
  personId: string;
  name: string;
  kind: DeviceKind;
}

/** A list of rooms the person made, such as Work or Family. */
export interface ChatList {
  id: string;
  name: string;
}

/** An invitation from a person who is not a contact, waiting for an answer. */
export interface Invitation {
  letterId: string;
  personId: string;
  name: string;
  kind: DeviceKind;
  roomId: string;
  direct: boolean;
  title: string | null;
}

/** A person chosen as a contact, with all its devices. */
export interface Contact {
  personId: string;
  name: string;
  kind: DeviceKind;
  devices: string[];
  blocked: boolean;
  /** The person has a mailbox, so it can be invited into a room. */
  invitable: boolean;
  /** The photo id of the first of the person's devices that has one. */
  photo?: string | null;
}

/** A one time friend name this person left on the relay, such as `@funnyMonkey`. */
export interface FriendName {
  name: string;
  /** When the relay deletes the card unclaimed, RFC 3339. */
  expiresAt: string;
}

export type Presence = 'online' | 'away' | 'working' | 'offline';

/** What a member of a room does now, from its signals. */
export interface Activity {
  deviceId: string;
  presence: Presence;
  typing: boolean;
  /** Recording a voice message, which shows apart from typing; `typing` is true with it. */
  recording: boolean;
  readSeq?: number;
  /** What an agent at work says it does, such as `Drafting release notes`, while it shows working. */
  step?: string | null;
}

/** What this device shares; each is shared both ways, as in Signal. */
/**
 * Who receives the person's photo or online status: everyone, the rooms where every member is a contact or a device
 * of the person, or only the person's own devices.
 */
export type Audience = 'everyone' | 'contacts' | 'nobody';

/** What this device shares; typing and read positions both ways, presence and photo each with its audience. */
export interface Privacy {
  shareTyping: boolean;
  shareRead: boolean;
  presence: Audience;
  photo: Audience;
}

/** How far a message of this person got: kept here, refused, taken by the relay, received by all, read by all. */
export type Delivery = 'pending' | 'failed' | 'sent' | 'delivered' | 'read';

export interface ChatMessage {
  roomId: string;
  /** Names the message in its room; lists key by it, since a message in the outbox has no seq yet. */
  id: string;
  /** The message's place in the room's log; 0 while it waits in the outbox. */
  seq: number;
  senderDeviceId: string;
  authorName: string;
  authorKind: DeviceKind;
  text: string;
  at: string;
  own: boolean;
  shared: boolean;
  /** The members the text names with `@`, by device id. */
  mentions: string[];
  /** This device could not decrypt the message: `text` says so in place of its content. */
  unreadable: boolean;
  /** How far a message of this person got; absent for the messages of others. */
  delivery?: Delivery;
  /** Why the relay refused a message of this person, which then waits to be retried or discarded. */
  failure?: string;
  /** The message this one answers, as this device knows it now. */
  replyTo?: Quote;
  /** Forwarded from another room. */
  forwarded?: boolean;
  /** When its author last edited it. */
  editedAt?: string;
  /** Deleted for everyone: `text` is empty, and the app says so in its place. */
  deleted?: boolean;
  /** The reactions by emoji, in the order each emoji first appeared. */
  reactions?: ReactionCount[];
  /** Pinned for the room's members. */
  pinned?: boolean;
  /** Starred by this person. */
  starred?: boolean;
  /** Photos, videos, voice messages or files; `text` is then their caption. */
  attachments?: AttachmentView[];
  /** The text names every member; only a room admin's counts. */
  mentionsAll?: boolean;
  poll?: PollView;
  event?: EventView;
  /** What happened to the room, shown among its messages; such a message has no author. */
  system?: SystemEvent;
  /** When the message disappears, in ms since the epoch. */
  expiresAtMs?: number;
  /** The message is only emoji, this many (1 to 3), which apps show larger; 0 otherwise. */
  largeEmoji: number;
  /** A person shared as a contact card, which `addSharedContact` adds. */
  contact?: SharedContact;
  /** A preview of the text's first link, made by the sender's device. */
  linkPreview?: LinkPreview;
  /** A kind of message this version does not show; `text` holds what its sender wrote for such versions. */
  unsupported?: boolean;
}

/** What a reply shows of the message it answers. */
export interface Quote {
  id: string;
  authorName: string;
  /** The start of its text on one line; empty when it was deleted. */
  excerpt: string;
  /** This device holds the message, so a tap can jump to it. */
  available: boolean;
  deleted: boolean;
  /** The message is this person's own, so the quote says "You" in place of their name. */
  own: boolean;
  /** The room a private reply's message was posted in; absent for a reply in the message's own room. */
  origin?: QuoteOrigin | null;
}

/** The room of the message a private reply answers. */
export interface QuoteOrigin {
  roomId: string;
  /** Its title as this device knows it, else as the replier knew it. */
  roomTitle?: string | null;
}

/** How many members reacted to a message with one emoji, and whether this person is one. */
export interface ReactionCount {
  emoji: string;
  count: number;
  mine: boolean;
}

export type AttachmentKind = 'image' | 'video' | 'voice' | 'audio' | 'file';

export type TransferState = 'uploading' | 'downloading' | 'ready' | 'failed';

/** An attachment as the app shows it: its description, and how far its bytes got. */
export interface AttachmentView {
  id: string;
  kind: AttachmentKind;
  mime: string;
  name?: string | null;
  size: number;
  width?: number | null;
  height?: number | null;
  durationMs?: number | null;
  /** Up to 64 levels from 0 to 255 of a voice message's loudness. */
  waveform: number[];
  state: TransferState;
  /** Chunks sent or received so far, of `total`. */
  done: number;
  total: number;
}

/** A page of a room's history, oldest first, and whether older messages remain before it. */
export interface MessagePage {
  messages: ChatMessage[];
  moreBefore: boolean;
}

export interface PendingJoin {
  roomId: string;
  requestId: string;
  deviceId: string;
  name: string;
  kind: DeviceKind;
  /** For a device asking to join the person's devices: the code its screen shows. */
  code?: string | null;
}

/** A device of this person. */
export interface DeviceInfo {
  deviceId: string;
  name: string;
  thisDevice: boolean;
}

/** A room as a person sees it from an invite link, before joining. */
export interface InvitePreview {
  roomId: string;
  /** The room's name, carried in the link's fragment; null for an older link or a room without a name. */
  title: string | null;
  memberCount: number;
  approval: boolean;
  expiresAt: string;
  /** This device is in the room already. */
  joined: boolean;
}

/** A link this device made for a room that still works. */
export interface InviteLinkInfo {
  inviteId: string;
  link: string;
  expiresAt: string;
}

/** What anyone reads of a listed room before asking to join it. */
export interface ListingView {
  slug: string;
  roomId: string;
  title: string;
  description: string;
  memberCount: number;
  maxMembers: number;
}

/** A join request this device sent, still waiting for an admin. */
export interface JoinPending {
  roomId: string;
  requestId: string;
  /** The room's name as the invitation gave it, when it named one. */
  title?: string | null;
}

export type ClientEvent =
  | { type: 'message'; message: ChatMessage }
  | { type: 'joinedRoom'; room: RoomInfo }
  | { type: 'roomUpdated'; room: RoomInfo }
  | { type: 'joinRequested'; request: PendingJoin }
  | { type: 'joinRejected'; roomId: string; requestId: string }
  /** A request of a room this device administers no longer waits: an admin here or elsewhere decided it. */
  | { type: 'joinClosed'; roomId: string; requestId: string }
  | { type: 'leftRoom'; roomId: string; title: string | null; unsent: string[] }
  | { type: 'historyImported'; roomId: string; count: number; sharedBy: string }
  | { type: 'connection'; live: boolean }
  | { type: 'activity'; roomId: string; activity: Activity }
  /** A message of this person moved through the outbox; apps replace the message of the same id. */
  | { type: 'outgoing'; message: ChatMessage }
  /** Every own message up to `deliveredSeq` shows delivered, up to `readSeq` read. */
  | { type: 'delivery'; roomId: string; deliveredSeq: number; readSeq: number }
  | { type: 'contactsUpdated'; contacts: Contact[] }
  | { type: 'invited'; invitation: Invitation }
  | { type: 'devicesUpdated'; devices: DeviceInfo[] }
  | { type: 'deviceUnknown' }
  /** A message changed: edited, deleted, reacted to, pinned or starred, here or by another member. */
  | { type: 'messageUpdated'; message: ChatMessage }
  /** An attachment's bytes moved: `done` of `total` chunks sent or received. */
  | { type: 'transfer'; roomId: string; messageId: string; attachmentId: string; done: number; total: number }
  | { type: 'listsUpdated'; lists: ChatList[] }
  /** The relay refused a change to a message, which shows as before; `text` holds an edit's text. */
  | { type: 'changeRefused'; roomId: string; messageId: string; change: string; text: string | null; reason: string }
  /** Another member reacted to one of the person's messages, in a room that notifies it: a notification to show. */
  | { type: 'reactionReceived'; roomId: string; messageId: string; emoji: string; name: string; excerpt: string }
  /** Messages left the room by themselves, as disappearing messages do; apps drop them. */
  | { type: 'messagesRemoved'; roomId: string; ids: string[] }
  | { type: 'error'; message: string };

/** Why a person is reported, as the relay's operator sorts reports. */
export type ReportReason = 'spam' | 'harassment' | 'sexualContent' | 'violence' | 'illegalContent' | 'other';

/**
 * A report to the relay's operator. The SDK adds the person's name and devices, and the text of each message quoted.
 */
export interface Report {
  /** The room the report is about; quoting messages needs it. */
  roomId?: string;
  /** A person id, or the device id of a member of `roomId` whose person card this device never received. */
  subject: string;
  reason: ReportReason;
  /** The reporter's own words, 2,000 characters at most. */
  details?: string;
  messageSeqs: number[];
}
