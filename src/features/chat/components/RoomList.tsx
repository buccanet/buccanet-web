import { NavLink } from 'react-router';

import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import type { ChatMessage, RoomInfo } from '@/sdk/types';
import { memberCount } from '../utils/memberCount';
import { roomName, roomPeer } from '../utils/roomName';

interface RoomListProps {
  rooms: RoomInfo[];
  messages: Record<string, ChatMessage[]>;
}

const UnreadBadge = ({ count }: { count: number }) => (
  <span
    className="ml-auto shrink-0 rounded-full bg-signal px-1.5 text-[11px] font-semibold text-signal-ink"
    aria-label={`${count} unread`}
  >
    {count}
  </span>
);

const ROW = 'flex items-center gap-3 px-4 py-3 transition hover:bg-ink-3';

/** One room: a direct chat shows the other person's photo, any other room its initials. */
const RoomRow = ({ room, last }: { room: RoomInfo; last: ChatMessage | undefined }) => {
  const agents = room.members.filter((member) => member.kind === 'agent').length;
  const peer = roomPeer(room);
  return (
    <NavLink
      to={`/chat/${room.roomId}`}
      className={({ isActive }) => `${ROW} ${isActive ? 'bg-ink-3' : ''}`}
    >
      <PhotoAvatar name={roomName(room)} kind={peer?.kind ?? 'human'} photo={peer?.photo} size={40} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-medium">{roomName(room)}</span>
          {agents > 0 ? <span className="shrink-0 font-mono text-[11px] text-agent">{agents} ai</span> : null}
          {room.unread > 0 ? <UnreadBadge count={room.unread} /> : null}
        </span>
        <span className="block truncate text-sm text-chalk-2">
          {last ? `${last.own ? 'You' : last.authorName}: ${last.text}` : memberCount(room.members.length)}
        </span>
      </span>
    </NavLink>
  );
};

export const RoomList = ({ rooms: all, messages }: RoomListProps) => {
  // The Devices dialog shows the person's devices room, so the list leaves it out.
  const rooms = all.filter((room) => !room.devices);
  if (rooms.length === 0) {
    return (
      <p className="p-5 text-sm text-chalk-2">No room yet. Create one, or open an invite link someone sent you.</p>
    );
  }
  return (
    <nav aria-label="Rooms" className="scroll-thin flex-1 overflow-y-auto">
      {rooms.map((room) => <RoomRow key={room.roomId} room={room} last={messages[room.roomId]?.at(-1)} />)}
    </nav>
  );
};
