import { useState } from 'react';

import { hasPasscode } from '@/features/lock/utils/passcode';
import { markRead } from '@/features/chat/actions';
import type { DeviceSession } from '@/sdk/session';
import type { RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import * as organize from '../api/organize';
import { isUnread } from '../utils/roomFilter';

/** A dialog a room's actions open: its notification level, its lists, or the passcode before the first lock. */
export type RoomActionDialog = 'notifications' | 'lists' | 'passcode' | 'wallpaper' | null;

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** Reads every message of the room, which also takes the person's unread mark off. */
const markAllRead = async (session: DeviceSession, room: RoomInfo): Promise<void> => {
  if (room.unread > 0) {
    await markRead(session, room.roomId, room.lastSeq);
  }
  if (room.markedUnread) {
    await organize.setMarkedUnread(session, room.roomId, false);
  }
  await session.refreshRooms();
};

/** What the person does to a room from its row: pin, archive, mark, lock, and the dialogs for the rest. */
export const useRoomActions = (room: RoomInfo) => {
  const session = useSession();
  const [dialog, setDialog] = useState<RoomActionDialog>(null);
  const attempt = (change: Promise<void>) =>
    void change.catch((cause: unknown) => session.showNotice(messageOf(cause)));
  const lock = () => attempt(organize.setRoomLocked(session, room.roomId, true));
  return {
    dialog,
    close: () => setDialog(null),
    togglePin: () => attempt(organize.setRoomPinned(session, room.roomId, !room.pinnedAtMs)),
    toggleArchive: () => attempt(organize.setArchived(session, room.roomId, !room.archived)),
    toggleUnread: () => attempt(isUnread(room)
      ? markAllRead(session, room)
      : organize.setMarkedUnread(session, room.roomId, true)),
    toggleLock: () => {
      if (room.locked) {
        attempt(organize.setRoomLocked(session, room.roomId, false));
      } else if (hasPasscode()) {
        lock();
      } else {
        setDialog('passcode');
      }
    },
    lock,
    openNotifications: () => setDialog('notifications'),
    openLists: () => setDialog('lists'),
    openWallpaper: () => setDialog('wallpaper'),
  };
};

export type RoomActions = ReturnType<typeof useRoomActions>;
