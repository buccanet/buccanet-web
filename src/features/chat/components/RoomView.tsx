import { Link } from 'react-router';

import { Button } from '@/components/ui/Button';
import type { RoomInfo } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { useMarkRead } from '../hooks/useMarkRead';
import { roomName } from '../utils/roomName';
import { StepLines, TypingLine } from './ActivityLines';
import { Composer } from './Composer';
import { Conversation } from './Conversation';
import { PublicRoomNotice } from './PublicRoomNotice';

export type RoomDialog = 'people' | 'rules' | 'invite' | 'add';

interface RoomViewProps {
  room: RoomInfo;
  waiting: number;
  onOpen: (dialog: RoomDialog) => void;
}

/**
 * The room's name and members, and the buttons that open its dialogs. A direct chat stays between its two persons,
 * so it offers no Add people.
 */
const RoomHeader = ({ room, waiting, onOpen }: RoomViewProps) => (
  <header className="flex items-center gap-3 border-b border-line px-4 py-3">
    <Link to="/" className="text-chalk-2 md:hidden" aria-label="Back to rooms">‹</Link>
    <div className="min-w-0 flex-1">
      <h1 className="truncate font-semibold">{roomName(room)}</h1>
      <p className="truncate text-xs text-chalk-2">{room.members.map((member) => member.name).join(', ')}</p>
    </div>
    <Button variant="outline" size="compact" className="lg:hidden" onClick={() => onOpen('people')}>
      People{waiting > 0 ? ` · ${waiting}` : ''}
    </Button>
    <Button variant="outline" size="compact" onClick={() => onOpen('rules')}>Rules</Button>
    {room.peer ? null : (
      <Button variant="outline" size="compact" onClick={() => onOpen('add')}>Add people</Button>
    )}
    <Button variant="outline" size="compact" onClick={() => onOpen('invite')}>Invite</Button>
  </header>
);

/** One room: its header and dialogs, the notices, the conversation and the message field. */
export const RoomView = ({ room, waiting, onOpen }: RoomViewProps) => {
  const state = useBuccanet();
  const session = useSession();
  const me = state.me?.deviceId ?? '';
  const messages = state.messages[room.roomId] ?? [];
  const activity = state.activity[room.roomId] ?? {};
  useMarkRead(room.roomId, messages.at(-1)?.seq, room.readSeq);
  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <RoomHeader room={room} waiting={waiting} onOpen={onOpen} />
      {room.listed ? <PublicRoomNotice /> : null}
      {state.notice ? (
        <button
          type="button"
          onClick={session.dismissNotice}
          className="border-b border-line bg-signal/10 px-4 py-2 text-left text-sm text-signal"
        >
          {state.notice}
        </button>
      ) : null}
      <Conversation messages={messages} me={me} members={room.members} activity={activity} />
      <StepLines members={room.members} activity={activity} me={me} />
      <TypingLine members={room.members} activity={activity} me={me} />
      <Composer roomId={room.roomId} members={room.members} me={me} />
    </section>
  );
};
