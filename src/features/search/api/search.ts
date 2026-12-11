/** Searching the device: across rooms, contacts and messages, within one room, and by date. */

import type { DeviceSession } from '@/sdk/session';
import type { SearchHit, SearchResults } from '@/sdk/messageTypes';

/** Rooms, contacts, then messages newest first; every word must match, case and accents aside. */
export const searchAll = async (session: DeviceSession, query: string): Promise<SearchResults> =>
  (await session.requireClient().search(query)) as SearchResults;

/** The matches of one room, oldest first. */
export const searchRoom = async (session: DeviceSession, roomId: string, query: string): Promise<SearchHit[]> =>
  (await session.requireClient().searchRoom(roomId, query)) as SearchHit[];

/** The message to show for a date in a room, if the device holds any. */
export const messageNear = async (session: DeviceSession, roomId: string, atMs: number): Promise<string | null> =>
  (await session.requireClient().messageNear(roomId, atMs)) ?? null;
