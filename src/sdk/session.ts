/**
 * A Buccanet device of this browser. A session owns one wasm client, persists its state under
 * its own IndexedDB key, and exposes a snapshot React reads with useSyncExternalStore. Only one
 * tab holds a device (navigator.locks); others show that it is open elsewhere. The page has two
 * sessions: the person's device, and the agent device a visitor runs in the Try it room.
 */

import init, { BuccanetClient } from './pkg/buccanet.js';
import { PhotoUrls, photoIdsOf } from './photos';
import { archiveState, loadState, saveState } from './storage';
import type {
  Activity, ChatMessage, ClientEvent, Contact, DeviceInfo, DeviceKind, Invitation, PendingJoin, RoomInfo,
} from './types';

export {
  agentJoinCommand, agentPrompt, agentSilent, agentWakes, checkSecret, inviteMessage,
} from './pkg/buccanet.js';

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
  rooms: RoomInfo[];
  messages: Record<string, ChatMessage[]>;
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
  live: boolean;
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

type EventListener = (event: ClientEvent) => void;

/** The relay's answer for a well formed token whose device it no longer has. */
const DEVICE_UNKNOWN = 'device_unknown';

const FORGOTTEN = 'The relay no longer knows the device of this browser. '
  + 'Its keys are set aside in this browser, and you can create a new device.';

const failureOf = (error: unknown): string =>
  `The relay could not open this device: ${error instanceof Error ? error.message : String(error)}`;

/** What a device shows before it opens, and after the relay forgot it. */
const EMPTY = {
  me: null, rooms: [], messages: {}, pending: [], activity: {}, contacts: [], blocked: [], invitations: [], devices: [],
} satisfies Partial<Snapshot>;

let wasm: Promise<unknown> | null = null;
const loadWasm = (): Promise<unknown> => {
  wasm ??= init();
  return wasm;
};

const relayUrl = (): string => window.location.origin;

export class DeviceSession {
  private client: BuccanetClient | null = null;
  /** Set once the relay forgot this browser's device, until a new device is created. */
  private forgotten = false;
  private snapshot: Snapshot = { status: 'loading', ...EMPTY, live: false, notice: null, failure: null, photos: {} };
  private readonly photoUrls = new PhotoUrls(
    async (id) => this.requireClient().photo(id),
    (photos) => this.publish({ photos }),
  );
  private readonly listeners = new Set<() => void>();
  private readonly eventListeners = new Set<EventListener>();
  private booting: Promise<void> | null = null;

  constructor(private readonly options: SessionOptions) {}

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): Snapshot => this.snapshot;

  /** Every event of the device, after the snapshot took it in. */
  listen = (listener: EventListener): (() => void) => {
    this.eventListeners.add(listener);
    return () => this.eventListeners.delete(listener);
  };

  requireClient = (): BuccanetClient => {
    if (!this.client) {
      throw new Error('The device is not ready yet.');
    }
    return this.client;
  };

  refreshRooms = async (): Promise<void> => {
    const rooms = (await this.requireClient().rooms()) as RoomInfo[];
    rooms.sort((a, b) => b.lastSeq - a.lastSeq);
    this.publish({ rooms });
  };

  refreshInvitations = async (): Promise<void> => {
    this.publish({ invitations: (await this.requireClient().invitations()) as Invitation[] });
  };

  /** Reads the blocked persons again: the change that raised `contactsUpdated` may have blocked or unblocked one. */
  refreshBlocked = async (): Promise<void> => {
    this.publish({ blocked: (await this.requireClient().blocked()) as Contact[] });
  };

  refreshMessages = async (roomId: string): Promise<void> => {
    const list = (await this.requireClient().messages(roomId, 0)) as ChatMessage[];
    this.publish({ messages: { ...this.snapshot.messages, [roomId]: list } });
  };

  /** Holds the tab lock for the page's lifetime, then opens the stored device if there is one. Idempotent. */
  boot = (): Promise<void> => {
    this.booting ??= this.openDevice();
    return this.booting;
  };

  /** Opens the stored device again after a failure, under the tab lock the page already holds. */
  retry = async (): Promise<void> => {
    if (this.snapshot.status === 'failed') {
      this.publish({ status: 'loading', failure: null });
      await this.openStored();
    }
  };

  /** Reads this device's photo id again: after a change here, or one another device of the person made. */
  refreshOwnPhoto = async (): Promise<void> => {
    const me = this.snapshot.me;
    const photo = (await this.requireClient().ownPhoto()) ?? null;
    if (me && photo !== me.photo) {
      this.publish({ me: { ...me, photo } });
    }
  };

  createDevice = async (name: string): Promise<void> => {
    this.forgotten = false;
    const instance = await BuccanetClient.register(relayUrl(), name, this.options.kind, this.handleEvent, this.persist);
    await this.start(instance);
  };

  dismissNotice = (): void => this.publish({ notice: null });

  removePending = (requestId: string): void =>
    this.publish({ pending: this.snapshot.pending.filter((pending) => pending.requestId !== requestId) });

  private publish(patch: Partial<Snapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach((listener) => listener());
    if ('me' in patch || 'rooms' in patch || 'contacts' in patch || 'blocked' in patch) {
      const { me, rooms, contacts, blocked } = this.snapshot;
      this.photoUrls.follow(photoIdsOf(me?.photo ?? null, rooms, [...contacts, ...blocked]));
    }
  }

  /** Saves run in the order the client hands them over; a failed one is shown to the person. */
  private persist = (state: Uint8Array): void => {
    // A device the relay forgot stays in its archive: nothing writes it back under the live key.
    if (this.forgotten) {
      return;
    }
    saveState(this.options.storageKey, state).catch((error: unknown) => {
      console.error('buccanet', error);
      this.publish({ notice: 'This browser could not save the device. Recent changes may be lost after a reload.' });
    });
  };

  private appendMessage(message: ChatMessage): void {
    const current = this.snapshot.messages[message.roomId] ?? [];
    if (current.some((item) => item.seq === message.seq)) {
      return;
    }
    const next = [...current, message].sort((a, b) => a.seq - b.seq);
    this.publish({ messages: { ...this.snapshot.messages, [message.roomId]: next } });
  }

  /** The events that change a room: its messages, members, requests and what its members do. */
  private onRoomEvent(event: ClientEvent): boolean {
    switch (event.type) {
      case 'message':
        this.appendMessage(event.message);
        void this.refreshRooms();
        return true;
      case 'joinRequested': {
        const others = this.snapshot.pending.filter((pending) => pending.requestId !== event.request.requestId);
        this.publish({ pending: [...others, event.request] });
        return true;
      }
      case 'joinedRoom':
      case 'roomUpdated':
      case 'leftRoom':
        // A request decided here or by another admin, or approved on its own, leaves the list with the room's change.
        void this.refreshRooms().then(() => this.loadPending());
        // A photo another device of the person chose or removed arrives the same way, and becomes this device's.
        void this.refreshOwnPhoto();
        return true;
      case 'historyImported': {
        void this.refreshMessages(event.roomId);
        const count = `${event.count} earlier ${event.count === 1 ? 'message' : 'messages'}`;
        this.publish({ notice: `${event.sharedBy} shared ${count}.` });
        return true;
      }
      case 'activity': {
        const room = { ...this.snapshot.activity[event.roomId], [event.activity.deviceId]: event.activity };
        this.publish({ activity: { ...this.snapshot.activity, [event.roomId]: room } });
        return true;
      }
      default:
        return false;
    }
  }

  /** The events about the device, its person, its contacts and its connection. */
  private onDeviceEvent(event: ClientEvent): void {
    switch (event.type) {
      case 'joinRejected':
        this.publish({ notice: 'Your request to join was declined.' });
        return;
      case 'connection':
        this.publish({ live: event.live });
        return;
      case 'contactsUpdated':
        this.publish({ contacts: event.contacts });
        void this.refreshBlocked();
        return;
      case 'deviceUnknown':
        void this.forgetDevice();
        return;
      case 'devicesUpdated':
        this.publish({ devices: event.devices });
        return;
      case 'invited':
        void this.refreshInvitations();
        return;
      case 'error':
        console.warn('buccanet', event.message);
    }
  }

  private handleEvent = (value: unknown): void => {
    const event = value as ClientEvent;
    if (!this.onRoomEvent(event)) {
      this.onDeviceEvent(event);
    }
    this.eventListeners.forEach((listener) => listener(event));
  };

  private async loadPending(): Promise<void> {
    const client = this.requireClient();
    const admin = this.snapshot.rooms.filter((room) => room.admin);
    const lists = await Promise.all(admin.map((room) => client.pendingRequests(room.roomId) as Promise<PendingJoin[]>));
    this.publish({ pending: lists.flat() });
  }

  private async start(instance: BuccanetClient): Promise<void> {
    this.client = instance;
    // Ready once the relay has accepted the device, so nothing acts for a device it refuses.
    await instance.sync();
    const photo = (await instance.ownPhoto()) ?? null;
    const me = { deviceId: instance.deviceId(), name: instance.name(), kind: this.options.kind, photo };
    this.publish({ status: 'ready', me, failure: null });
    await this.refreshRooms();
    await Promise.all(this.snapshot.rooms.map((room) => this.refreshMessages(room.roomId)));
    await this.loadPending();
    this.publish({ contacts: (await instance.contacts()) as Contact[] });
    await this.refreshBlocked();
    await this.refreshInvitations();
    this.publish({ devices: (await instance.devices()) as DeviceInfo[] });
    this.followVisibility(instance);
    void instance.run();
  }

  /** Away while the page is hidden; the rooms hear it with their next heartbeat. */
  private followVisibility(instance: BuccanetClient): void {
    instance.setAway(document.hidden);
    document.addEventListener('visibilitychange', () => instance.setAway(document.hidden));
  }

  /**
   * Only the relay's `device_unknown` means the device is gone: its blob moves to an archive key
   * in this browser and the page offers a new device. Any other failure keeps the device and shows
   * the failure.
   */
  private onRestoreFailed = async (error: unknown): Promise<void> => {
    console.error('buccanet', error);
    this.client = null;
    if ((error as { code?: string } | null)?.code !== DEVICE_UNKNOWN) {
      this.publish({ status: 'failed', failure: failureOf(error) });
      return;
    }
    await this.forgetDevice();
  };

  /** Sets aside a device the relay no longer knows, at start or while it runs, and offers a new one. */
  private async forgetDevice(): Promise<void> {
    this.forgotten = true;
    this.client = null;
    await archiveState(this.options.storageKey);
    this.publish({ status: 'needs-device', ...EMPTY, failure: FORGOTTEN });
  }

  private async openStored(): Promise<void> {
    const stored = await loadState(this.options.storageKey);
    if (!stored) {
      this.publish({ status: 'needs-device' });
      return;
    }
    try {
      await this.start(BuccanetClient.restore(stored, this.handleEvent, this.persist));
    } catch (error) {
      await this.onRestoreFailed(error);
    }
  }

  private async openDevice(): Promise<void> {
    await loadWasm();
    await new Promise<void>((settled) => {
      void navigator.locks.request(this.options.lockName, { ifAvailable: true }, async (lock) => {
        if (!lock) {
          this.publish({ status: 'elsewhere' });
          settled();
          return;
        }
        await this.openStored();
        settled();
        await new Promise(() => {});
      });
    });
  }
}

/** The person's own device: their rooms, invites and joins. */
export const personSession = new DeviceSession({ lockName: 'buccanet-device', storageKey: 'state', kind: 'human' });
