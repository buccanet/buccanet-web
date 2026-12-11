import type { RoomInfo } from '@/sdk/types';

import { roomStrings } from '../constants/roomStrings';
import { messageGist, oneLine } from './messageGist';

export interface RoomPreview {
  /** The text is the person's unsent draft, which the list marks as such. */
  draft: boolean;
  text: string;
}

const firstName = (name: string): string => name.trim().split(/\s+/)[0] ?? name;

/**
 * What a room's row says under its name: the draft the person left, else the newest message after `You: ` for
 * the person's own or the author's first name in a group, else how many members the room has. What happened to
 * the room shows without an author.
 */
export const roomPreview = (room: RoomInfo): RoomPreview => {
  if (room.draft?.trim()) {
    return { draft: true, text: oneLine(room.draft) };
  }
  const last = room.lastMessage;
  if (!last) {
    return { draft: false, text: roomStrings.members(room.members.length) };
  }
  if (last.system) {
    return { draft: false, text: messageGist(last) };
  }
  const author = room.peer ? '' : roomStrings.authorPrefix(firstName(last.authorName));
  return { draft: false, text: `${last.own ? roomStrings.ownPrefix : author}${messageGist(last)}` };
};
