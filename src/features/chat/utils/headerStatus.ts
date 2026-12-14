/**
 * The line under a room's name: who records or types now, else a direct chat's peer presence as the peer shares
 * it, else the members' names. Pure, from the room and what its members do.
 */

import type { Activity, RoomInfo } from '@/sdk/types';

import { conversationStrings } from '../constants/conversationStrings';
import { roomDialogStrings } from '../constants/roomDialogStrings';
import { roomPeer } from './roomName';

export interface HeaderStatus {
  text: string;
  /** Something happening now, shown in the accent. */
  live: boolean;
}

export const headerStatus = (room: RoomInfo, activity: Record<string, Activity>, me: string): HeaderStatus => {
  const others = room.members.filter((member) => member.deviceId !== me && !member.own);
  const recording = others.filter((member) => activity[member.deviceId]?.recording).map((member) => member.name);
  if (recording.length > 0) {
    return { text: conversationStrings.recording(recording), live: true };
  }
  const typing = others.filter((member) => activity[member.deviceId]?.typing).map((member) => member.name);
  if (typing.length > 0) {
    return { text: conversationStrings.typing(typing), live: true };
  }
  // A direct chat never lists its members: its line says only that the other person is online, if it shares it.
  if (room.peer) {
    const peer = roomPeer(room);
    const presence = peer ? activity[peer.deviceId]?.presence : undefined;
    return { text: presence === 'online' ? roomDialogStrings.presence.online : '', live: false };
  }
  return { text: room.members.map((member) => member.name).join(', '), live: false };
};
