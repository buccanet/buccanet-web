/** What a device session shows: the snapshot React reads, and how it starts empty. */

import type { Activity, ChatList, Contact, DeviceInfo, DeviceKind, Invitation, PendingJoin, RoomInfo } from './types';

export type SessionStatus = 'loading' | 'needs-device' | 'ready' | 'elsewhere' | 'failed';

/** This device: its name, its kind and the id of its photo. */
export interface Me {
  deviceId: string;
  name: string;
  kind: DeviceKind;
  photo: string | null;
}

export interface Snapshot {
  status: SessionStatus;
  me: Me | null;
  /** The rooms, most recently active first, as the SDK orders them. */
  rooms: RoomInfo[];
  pending: PendingJoin[];
  /** What the members of each room do now, by room then device. */
  activity: Record<string, Record<string, Activity>>;
  contacts: Contact[];
  /** The persons blocked, which `contacts` leaves out. */
  blocked: Contact[];
  /** Invitations from persons who are not contacts, waiting for an answer. */
  invitations: Invitation[];
  /** This person's devices. */
  devices: DeviceInfo[];
  /** The lists of rooms the person made. */
  lists: ChatList[];
  /** The stream to the relay is open. */
  live: boolean;
  /** The browser says it has a network; without one the app shows Offline in place of Connecting. */
  online: boolean;
  notice: string | null;
  /** Why the stored device did not open, or why the relay forgot it. */
  failure: string | null;
  /** An object URL for each photo id the members, the contacts and this device name. */
  photos: Record<string, string>;
}

export interface SessionOptions {
  /** The tab lock that keeps the device in one tab. */
  lockName: string;
  /** The IndexedDB key of the device's state. */
  storageKey: string;
  /** What the device is: a person's or an agent's. */
  kind: DeviceKind;
}

/** What a device shows before it opens, and after the relay forgot it. */
export const EMPTY = {
  me: null, rooms: [], pending: [], activity: {}, contacts: [], blocked: [], invitations: [], devices: [], lists: [],
} satisfies Partial<Snapshot>;

/** A member's activity as it arrives, with a read position that never moves back on a late signal. */
export const mergeActivity = (held: Activity | undefined, next: Activity): Activity => {
  const readSeq = Math.max(held?.readSeq ?? 0, next.readSeq ?? 0);
  return readSeq > 0 ? { ...next, readSeq } : next;
};
