import { UnlockScreen } from '@/features/lock/components/UnlockScreen';
import type { RoomInfo } from '@/sdk/types';

import { RoomHeader, type RoomDialog } from './RoomHeader';

interface LockedRoomProps {
  room: RoomInfo;
  waiting: number;
  onOpen: (dialog: RoomDialog) => void;
}

/** A locked room before the passcode: its header, and the passcode in place of its messages. */
export const LockedRoom = ({ room, waiting, onOpen }: LockedRoomProps) => (
  <section className="flex min-w-0 flex-1 flex-col">
    <RoomHeader room={room} waiting={waiting} onOpen={onOpen} />
    <UnlockScreen roomId={room.roomId} />
  </section>
);
