/** What a device session shows: the snapshot React reads, and how it starts empty. */

import type {
  Activity, ChatList, Contact, DeviceInfo, DeviceKind, Invitation, JoinPending, PendingJoin, RoomInfo,
} from './types';

export type SessionStatus = 'loading' | 'needs-device' | 'ready' | 'elsewhere' | 'failed';

/** This device: its name, its kind and the id of its photo. */
export interface Me {
  deviceId: string;
  name: string;
  kind: DeviceKind;
  photo: string | null;
}

/** The texts a room still held unsent when this device left it or was removed: its queue, then the draft. */
export interface UnsentTexts {
  roomId: string;
  title: string | null;
  texts: string[];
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
  /** This device's join requests still waiting for an admin, kept across reloads by the core. */
  waiting: JoinPending[];
  /** Requests of this device an admin turned down, shown until the person dismisses them. */
  declined: JoinPending[];
  /** Rooms this device left or lost with texts it never sent there, kept until the person dismisses them. */
  unsent: UnsentTexts[];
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
  unsent: [], waiting: [], declined: [],
} satisfies Partial<Snapshot>;

/** A member's activity as it arrives, with a read position that never moves back on a late signal. */
export const mergeActivity = (held: Activity | undefined, next: Activity): Activity => {
  const readSeq = Math.max(held?.readSeq ?? 0, next.readSeq ?? 0);
  return readSeq > 0 ? { ...next, readSeq } : next;
};

/** The members' activity with one member's new signal, by room then device. */
export const activityWith = (
  activity: Snapshot['activity'], roomId: string, next: Activity,
): Snapshot['activity'] => {
  const held = activity[roomId] ?? {};
  const merged = mergeActivity(held[next.deviceId], next);
  return { ...activity, [roomId]: { ...held, [merged.deviceId]: merged } };
};

/** The join requests to decide with one more, which replaces any earlier copy of it. */
export const pendingWith = (pending: PendingJoin[], request: PendingJoin): PendingJoin[] =>
  [...pending.filter((held) => held.requestId !== request.requestId), request];

interface LeftRoom {
  roomId: string;
  title: string | null;
  unsent: string[];
}

/**
 * What a room this device left or lost changes at once: its join requests go with it, without waiting to read them
 * again from the relay, and the texts it held unsent stay until the person copies or drops them.
 */
export const afterLeaving = (snapshot: Snapshot, left: LeftRoom): Pick<Snapshot, 'pending' | 'unsent'> => ({
  pending: snapshot.pending.filter((request) => request.roomId !== left.roomId),
  unsent: left.unsent.length > 0
    ? [...snapshot.unsent, { roomId: left.roomId, title: left.title, texts: left.unsent }]
    : snapshot.unsent,
});

/** A request of this device turned down: it stops waiting, and stays to tell the person until dismissed. */
export const afterTurnedDown = (snapshot: Snapshot, roomId: string): Pick<Snapshot, 'waiting' | 'declined'> => {
  const request = snapshot.waiting.find((held) => held.roomId === roomId) ?? { roomId, requestId: '', title: null };
  return {
    waiting: snapshot.waiting.filter((held) => held.roomId !== roomId),
    declined: [...snapshot.declined.filter((held) => held.roomId !== roomId), request],
  };
};
