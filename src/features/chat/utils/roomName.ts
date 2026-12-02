import type { RoomInfo } from '@/sdk/types';

/** The name a room shows: its title, or for a direct chat the other person's name. */
export const roomName = (room: RoomInfo): string => {
  if (room.title) {
    return room.title;
  }
  const peer = room.peer ? room.members.find((member) => member.personId === room.peer) : undefined;
  return peer?.name ?? `Room ${room.roomId.slice(0, 6)}`;
};
