import { useState } from 'react';
import { Link } from 'react-router';
import { ChevronLeft, Link2, ScrollText, UserPlus, Users } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import type { RoomInfo } from '@/sdk/types';
import { useBuccanet } from '@/sdk/useBuccanet';

import { conversationStrings } from '../constants/conversationStrings';
import { roomStrings } from '../constants/roomStrings';
import { useMarkRead } from '../hooks/useMarkRead';
import { useTimeline } from '../hooks/useTimeline';
import { roomName, roomPeer } from '../utils/roomName';
import { Composer } from './Composer';
import { Conversation } from './Conversation';
import { PublicRoomNotice } from './PublicRoomNotice';

export type RoomDialog = 'people' | 'rules' | 'invite' | 'add';

interface RoomViewProps {
  room: RoomInfo;
  waiting: number;
  onOpen: (dialog: RoomDialog) => void;
}

const BACK = 'grid size-11 shrink-0 place-items-center rounded-full text-muted transition hover:bg-raised hover:text-fg '
  + 'active:bg-line md:hidden';

/** The people button, with a dot while join requests wait for the person. */
const PeopleButton = ({ waiting, onOpen }: Pick<RoomViewProps, 'waiting' | 'onOpen'>) => (
  <span className="relative lg:hidden">
    <IconButton
      icon={Users} label={waiting > 0 ? roomStrings.peopleWaiting(waiting) : roomStrings.people}
      onClick={() => onOpen('people')}
    />
    {waiting > 0 ? <span aria-hidden className="absolute end-2 top-2 size-2 rounded-full bg-warn" /> : null}
  </span>
);

/**
 * The room's name and members, and the icons that open its dialogs. A direct chat stays between its two persons,
 * so it offers no Add people.
 */
const RoomHeader = ({ room, waiting, onOpen }: RoomViewProps) => (
  <header className="flex items-center gap-1 border-b border-line px-2 py-1 md:ps-4">
    <Link to="/" className={BACK} aria-label={roomStrings.back}>
      <Icon icon={ChevronLeft} className="rtl:-scale-x-100" />
    </Link>
    <div className="min-w-0 flex-1 px-1">
      <h1 className="truncate text-body font-semibold">{roomName(room)}</h1>
      <p className="truncate text-caption text-muted">{room.members.map((member) => member.name).join(', ')}</p>
    </div>
    <PeopleButton waiting={waiting} onOpen={onOpen} />
    <IconButton icon={ScrollText} label={roomStrings.rules} onClick={() => onOpen('rules')} />
    {room.peer ? null : <IconButton icon={UserPlus} label={roomStrings.addPeople} onClick={() => onOpen('add')} />}
    <IconButton icon={Link2} label={roomStrings.invite} onClick={() => onOpen('invite')} />
  </header>
);

const placeholderOf = (room: RoomInfo): string => {
  const peer = roomPeer(room);
  return peer ? conversationStrings.placeholderDirect(peer.name) : conversationStrings.placeholderRoom;
};

/**
 * One room: its header, the public room notice, the conversation and the message field. The page keys it by room,
 * so the history, the scroll and the draft of one room never follow the person into another.
 */
export const RoomView = ({ room, waiting, onOpen }: RoomViewProps) => {
  const state = useBuccanet();
  const me = state.me?.deviceId ?? '';
  const [opened] = useState(() => ({ readSeq: room.unread > 0 ? room.readSeq : null, draft: room.draft ?? '' }));
  const timeline = useTimeline(room.roomId, room.unread);
  const activity = state.activity[room.roomId] ?? {};
  useMarkRead(room.roomId, timeline.messages.findLast((message) => message.seq > 0)?.seq, room.readSeq);
  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <RoomHeader room={room} waiting={waiting} onOpen={onOpen} />
      {room.listed ? <PublicRoomNotice /> : null}
      <Conversation
        roomId={room.roomId} timeline={timeline} me={me} members={room.members} activity={activity}
        readSeqAtOpen={opened.readSeq}
      />
      <Composer
        roomId={room.roomId} members={room.members} me={me} draft={opened.draft} placeholder={placeholderOf(room)}
        onQueued={timeline.put}
      />
    </section>
  );
};
