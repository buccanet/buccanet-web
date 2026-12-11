/** Which rooms the list shows: the archive or the main list narrowed by a chip. Pure, so a switch reads nothing. */

import type { RoomInfo } from '@/sdk/types';

export type RoomFilter = { kind: 'all' } | { kind: 'unread' } | { kind: 'groups' } | { kind: 'list'; id: string };

export const ALL: RoomFilter = { kind: 'all' };

/** Unread messages wait in the room, or the person marked it unread. */
export const isUnread = (room: RoomInfo): boolean => room.unread > 0 || room.markedUnread;

const matches = (room: RoomInfo, filter: RoomFilter): boolean => {
  switch (filter.kind) {
    case 'all':
      return true;
    case 'unread':
      return isUnread(room);
    case 'groups':
      return !room.peer;
    case 'list':
      return room.lists.includes(filter.id);
  }
};

/** The person's rooms, apart from the devices room, kept in the SDK's order: pinned first, then by activity. */
export const listedRooms = (rooms: RoomInfo[], archived: boolean, filter: RoomFilter): RoomInfo[] =>
  rooms.filter((room) => !room.devices && room.archived === archived && (archived || matches(room, filter)));

export const sameFilter = (a: RoomFilter, b: RoomFilter): boolean =>
  a.kind === b.kind && (a.kind !== 'list' || (b.kind === 'list' && a.id === b.id));
