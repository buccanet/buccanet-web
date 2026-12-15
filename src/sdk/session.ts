/**
 * A Buccanet device of this browser. A session owns one wasm client, persists its state under
 * its own IndexedDB key, and exposes a snapshot React reads with useSyncExternalStore. Only one
 * tab holds a device (navigator.locks); others show that it is open elsewhere. The page has two
 * sessions: the person's device, and the agent device a visitor runs in the Try it room.
 */

import init, { BuccanetClient } from './pkg/buccanet.js';
import { withWordedErrors } from './errors';
import { followPage } from './page';
import { PhotoUrls, photoIdsOf } from './photos';
import { deleteMediaStore, openMediaStore } from './mediaStore';
import { archiveState, deleteState, loadState, saveState } from './storage';
import {
  activityWith, afterLeaving, afterTurnedDown, EMPTY, pendingWith, type SessionOptions, type Snapshot,
} from './snapshot';
import { sessionStrings } from './strings';
import type {
  ChatList, ClientEvent, Contact, DeviceInfo, Invitation, JoinPending, PendingJoin, RoomInfo,
} from './types';

export {
  agentJoinCommand, agentPrompt, agentSilent, agentWakes, attachmentMaxBytes, checkSecret, inviteMessage, textMaxChars,
} from './pkg/buccanet.js';
export type { Me, SessionOptions, SessionStatus, Snapshot } from './snapshot';

type EventListener = (event: ClientEvent) => void;

/** The relay's answer for a well formed token whose device it no longer has. */
const DEVICE_UNKNOWN = 'device_unknown';

const failureOf = (error: unknown): string =>
  sessionStrings.openFailed(error instanceof Error ? error.message : String(error));

let wasm: Promise<unknown> | null = null;
const loadWasm = (): Promise<unknown> => {
  wasm ??= init();
  return wasm;
};

const relayUrl = (): string => window.location.origin;

export class DeviceSession {
  private client: BuccanetClient | null = null;
  /** Counts the clients this session started: the events and saves of an earlier client are dropped. */
  private generation = 0;
  /** Stops the current client from following the page's visibility and network. */
  private stopFollowing: (() => void) | null = null;
  /** Counts the room list reads, so an older read that resolves late never replaces a newer one. */
  private roomsRead = 0;
  private snapshot: Snapshot = {
    status: 'loading', ...EMPTY, live: false, online: navigator.onLine, notice: null, failure: null, photos: {},
  };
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
      throw new Error(sessionStrings.notReady);
    }
    return this.client;
  };

  /** Reads the rooms in the SDK's order, most recently active first. */
  refreshRooms = async (): Promise<void> => {
    this.roomsRead += 1;
    const read = this.roomsRead;
    const rooms = (await this.requireClient().rooms()) as RoomInfo[];
    if (read === this.roomsRead) {
      this.publish({ rooms });
    }
  };

  refreshInvitations = async (): Promise<void> => {
    this.publish({ invitations: (await this.requireClient().invitations()) as Invitation[] });
  };

  /** Reads the blocked persons again: the change that raised `contactsUpdated` may have blocked or unblocked one. */
  refreshBlocked = async (): Promise<void> => {
    this.publish({ blocked: (await this.requireClient().blocked()) as Contact[] });
  };

  /** This device's join requests still waiting, as the core keeps them across reloads. */
  refreshWaiting = async (): Promise<void> => {
    this.publish({ waiting: (await this.requireClient().waitingJoins()) as JoinPending[] });
  };

  dismissDeclined = (roomId: string): void =>
    this.publish({ declined: this.snapshot.declined.filter((held) => held.roomId !== roomId) });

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
    const [onEvent, onState] = this.callbacks();
    const instance = await BuccanetClient.register(relayUrl(), name, this.options.kind, onEvent, onState);
    await this.start(instance);
  };

  /**
   * Deletes this device: the client leaves every room and has the relay delete what it holds for the device, then
   * this browser deletes the device's saved state and the page offers a new device.
   */
  deleteDevice = async (): Promise<void> => {
    await this.requireClient().deleteThisDevice();
    this.end();
    await Promise.all([deleteState(this.options.storageKey), deleteMediaStore(this.options.storageKey)]).finally(() => {
      this.publish({ status: 'needs-device', ...EMPTY, live: false, notice: null, failure: null });
    });
  };

  showNotice = (notice: string): void => this.publish({ notice });

  dismissNotice = (): void => this.publish({ notice: null });

  /** Lets go of the unsent texts of a room the person copied or chose to drop. */
  dismissUnsent = (roomId: string): void =>
    this.publish({ unsent: this.snapshot.unsent.filter((held) => held.roomId !== roomId) });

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

  /**
   * The callbacks of a new client. Once the session ends that client, it neither saves nor reports: a device the relay
   * forgot stays in its archive, and a deleted device writes nothing back.
   */
  private callbacks(): [(value: unknown) => void, (state: Uint8Array) => void] {
    this.generation += 1;
    const generation = this.generation;
    const whileCurrent = <T>(act: (value: T) => void) => (value: T): void => {
      if (generation === this.generation) {
        act(value);
      }
    };
    return [whileCurrent(this.handleEvent), whileCurrent(this.persist)];
  }

  /** Ends the current client: its later events and saves are dropped, and it stops following the page. */
  private end(): void {
    this.generation += 1;
    this.client = null;
    this.stopFollowing?.();
    this.stopFollowing = null;
  }

  /** Saves run in the order the client hands them over; a failed one is shown to the person. */
  private persist = (state: Uint8Array): void => {
    saveState(this.options.storageKey, state).catch((error: unknown) => {
      console.error('buccanet', error);
      this.publish({ notice: sessionStrings.saveFailed });
    });
  };

  /**
   * The events of a room's messages and the person's lists. A room's conversation follows its messages through
   * `listen`; the list here reads the rooms again for their order, preview and ticks.
   */
  private onMessageEvent(event: ClientEvent): boolean {
    switch (event.type) {
      case 'message':
      case 'outgoing':
      case 'delivery':
      case 'messageUpdated':
      case 'messagesRemoved':
        void this.refreshRooms();
        return true;
      case 'changeRefused':
        // A refused edit goes back to the composer, which says why; any other change says so here.
        if (event.text === null) {
          this.publish({ notice: sessionStrings.changeRefused(event.reason) });
        }
        void this.refreshRooms();
        return true;
      case 'listsUpdated':
        this.publish({ lists: event.lists });
        return true;
      default:
        return false;
    }
  }

  /** A room joined, changed or left: the rooms and the requests to decide, read again. */
  private roomsChanged(): void {
    // A request decided here or by another admin, or approved on its own, leaves the list with the room's change.
    void this.refreshRooms().then(() => this.loadPending());
    void this.refreshWaiting();
    // A photo another device of the person chose or removed arrives the same way, and becomes this device's.
    void this.refreshOwnPhoto();
  }

  /** The events that change a room's members, requests and what its members do. */
  private onRoomEvent(event: ClientEvent): boolean {
    switch (event.type) {
      case 'joinRequested':
        this.publish({ pending: pendingWith(this.snapshot.pending, event.request) });
        return true;
      case 'joinClosed':
        this.removePending(event.requestId);
        return true;
      case 'leftRoom':
        this.publish(afterLeaving(this.snapshot, event));
        this.roomsChanged();
        return true;
      case 'joinedRoom':
      case 'roomUpdated':
        this.roomsChanged();
        return true;
      case 'historyImported':
        void this.refreshRooms();
        this.publish({ notice: sessionStrings.historyShared(event.sharedBy, event.count) });
        return true;
      case 'activity':
        this.publish({ activity: activityWith(this.snapshot.activity, event.roomId, event.activity) });
        return true;
      default:
        return false;
    }
  }

  /** The events about the device, its person, its contacts and its connection. */
  private onDeviceEvent(event: ClientEvent): void {
    switch (event.type) {
      case 'joinRejected':
        this.publish(afterTurnedDown(this.snapshot, event.roomId));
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
    if (!this.onMessageEvent(event) && !this.onRoomEvent(event)) {
      this.onDeviceEvent(event);
    }
    this.eventListeners.forEach((listener) => listener(event));
  };

  /** The join requests of the rooms this device administers; asking for them needs the relay. */
  private async loadPending(): Promise<void> {
    const client = this.requireClient();
    const admin = this.snapshot.rooms.filter((room) => room.admin);
    // A room whose admin role is still being set up refuses for now; its requests come with its next update.
    const reads = admin.map((room) => client.pendingRequests(room.roomId) as Promise<PendingJoin[]>);
    const lists = await Promise.allSettled(reads);
    this.publish({ pending: lists.flatMap((list) => (list.status === 'fulfilled' ? list.value : [])) });
  }

  /**
   * Opens the device on what this browser saved, without waiting for the relay: the rooms, messages, drafts and
   * contacts are local. The stream then syncs, sends the outbox and reconnects by itself; a relay that no longer
   * knows the device says so through `deviceUnknown`.
   */
  private async start(instance: BuccanetClient): Promise<void> {
    this.client = withWordedErrors(instance);
    instance.setMediaStore(openMediaStore(this.options.storageKey));
    const photo = (await instance.ownPhoto()) ?? null;
    const me = { deviceId: instance.deviceId(), name: instance.name(), kind: this.options.kind, photo };
    await this.refreshRooms();
    this.publish({
      status: 'ready', me, failure: null,
      contacts: (await instance.contacts()) as Contact[],
      blocked: (await instance.blocked()) as Contact[],
      invitations: (await instance.invitations()) as Invitation[],
      devices: (await instance.devices()) as DeviceInfo[],
      lists: (await instance.lists()) as ChatList[],
      waiting: (await instance.waitingJoins()) as JoinPending[],
    });
    this.followPage(instance);
    void instance.run();
    this.loadPending().catch((error: unknown) => console.warn('buccanet', error));
  }

  /** Follows the page's visibility and the browser's network, until the session ends. */
  private followPage(instance: BuccanetClient): void {
    this.stopFollowing = followPage(instance, (online) => this.publish({ online }));
  }


  /**
   * Only the relay's `device_unknown` means the device is gone: its blob moves to an archive key
   * in this browser and the page offers a new device. Any other failure keeps the device and shows
   * the failure.
   */
  private onRestoreFailed = async (error: unknown): Promise<void> => {
    console.error('buccanet', error);
    this.end();
    if ((error as { code?: string } | null)?.code !== DEVICE_UNKNOWN) {
      this.publish({ status: 'failed', failure: failureOf(error) });
      return;
    }
    await this.forgetDevice();
  };

  /** Sets aside a device the relay no longer knows, at start or while it runs, and offers a new one. */
  private async forgetDevice(): Promise<void> {
    this.end();
    await archiveState(this.options.storageKey);
    this.publish({ status: 'needs-device', ...EMPTY, failure: sessionStrings.forgotten });
  }

  private async openStored(): Promise<void> {
    const stored = await loadState(this.options.storageKey);
    if (!stored) {
      this.publish({ status: 'needs-device' });
      return;
    }
    try {
      const [onEvent, onState] = this.callbacks();
      await this.start(BuccanetClient.restore(stored, onEvent, onState));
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
