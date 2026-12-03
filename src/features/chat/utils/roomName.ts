import type { MemberInfo, RoomInfo } from '@/sdk/types';

/** The other person's member in a direct chat. */
export const roomPeer = (room: RoomInfo): MemberInfo | undefined =>
  room.peer ? room.members.find((member) => member.personId === room.peer) : undefined;

/** The name a room shows: its title, or for a direct chat the other person's name. */
export const roomName = (room: RoomInfo): string => {
  if (room.title) {
    return room.title;
  }
  return roomPeer(room)?.name ?? `Room ${room.roomId.slice(0, 6)}`;
};
