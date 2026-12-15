/** Mirrors of the SDK's room settings, polls, events and the room events shown among the messages. */

import type { NotificationLevel } from './types';

/** An event a member proposes; times are RFC 3339 instants, shown in each member's time zone. */
export interface EventInfo {
  title: string;
  startsAt: string;
  endsAt?: string;
  location?: string;
  description?: string;
  cancelled?: boolean;
}

/** A person's answer to an event; `none` takes it back. */
export type RsvpAnswer = 'going' | 'maybe' | 'declined' | 'none';

export interface PollOption {
  text: string;
  votes: number;
  mine: boolean;
  /** The names of those who chose it. */
  voters: string[];
}

/** A poll with its answers so far. */
export interface PollView {
  question: string;
  options: PollOption[];
  multiple: boolean;
  closed: boolean;
  /** How many persons answered. */
  voters: number;
  /** When answers stop, in ms since the epoch, for a poll with a deadline. */
  closesAtMs?: number | null;
}

/** An event with its answers so far, by the names of those who gave them. */
export interface EventView {
  info: EventInfo;
  going: string[];
  maybe: string[];
  declined: string[];
  mine: RsvpAnswer;
}

/** What happened to a room, shown among its messages; such a message has no author. */
export type SystemEvent =
  | { type: 'memberJoined'; deviceId: string; name: string }
  | { type: 'memberLeft'; deviceId: string; name: string }
  | { type: 'adminAdded'; deviceId: string; name: string }
  | { type: 'adminRemoved'; deviceId: string; name: string }
  | { type: 'titleChanged'; title: string }
  | { type: 'descriptionChanged' }
  | { type: 'photoChanged' }
  | { type: 'adminsOnly'; on: boolean }
  | { type: 'disappearing'; secs: number }
  | { type: 'historySharing'; on: boolean };

/** A preview of a link, made by the sender's device so receivers never reach the site. */
export interface LinkPreview {
  url: string;
  title?: string;
  description?: string;
  /** An image of 8 KB at most, in unpadded URL safe base64. */
  thumbnail?: string;
}

/** What a room's details gather: photos and videos, files, voice messages, links or polls. */
export type SharedKind = 'media' | 'files' | 'voice' | 'links' | 'polls';

/** How rooms without a level of their own notify, and whether reactions to the person's messages do. */
export interface NotificationDefaults {
  direct: NotificationLevel;
  groups: NotificationLevel;
  reactions: boolean;
}

/** What an admin changes of a room's settings; an absent field stays as it is. */
export interface SettingsEdit {
  adminsOnly?: boolean;
  disappearingSecs?: number;
  shareHistory?: boolean;
  /** New members wait for an admin's approval; turning it off lets in who waits. */
  approval?: boolean;
  /** The most members the room holds, from 2 to 1,000 and no fewer than it holds now. */
  maxMembers?: number;
  agentBurst?: number;
}
