import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import { useShortcut } from '@/components/ui/shortcuts';
import { ToastSlot } from '@/components/ui/toastHost';
import { useMediaQuery } from '@/components/ui/useMediaQuery';
import { DropZone } from '@/features/media/components/DropZone';
import { useComposerMedia, type ComposerMedia } from '@/features/media/hooks/useComposerMedia';
import { useFileDrop } from '@/features/media/hooks/useFileDrop';
import { StrangerBanner, type Person } from '@/features/contacts/components/StrangerBanner';
import { RoomSearchBar } from '@/features/search/components/RoomSearchBar';
import type { ChatMessage, RoomInfo } from '@/sdk/types';
import { useBuccanet } from '@/sdk/useBuccanet';

import { conversationStrings } from '../constants/conversationStrings';
import { roomStrings } from '../constants/roomStrings';
import { SHORTCUTS } from '../constants/shortcuts';
import { useBulkActions, type BulkActions } from '../hooks/useBulkActions';
import { useComposerMode, type ComposerModeState } from '../hooks/useComposerMode';
import { InteractionsContext } from '../hooks/useInteractions';
import { useMarkRead } from '../hooks/useMarkRead';
import { useMentionJumps } from '../hooks/useMentionJumps';
import { useMessageInteractions, type MessageInteractions } from '../hooks/useMessageInteractions';
import { useTimeline, type Timeline } from '../hooks/useTimeline';
import { roomPeer } from '../utils/roomName';
import { hasRoles } from '../utils/roomRoles';
import { Composer } from './Composer';
import { Conversation } from './Conversation';
import { MessageSheets } from './conversation/MessageSheets';
import { PeerLeft } from './PeerLeft';
import { PinnedBar } from './PinnedBar';
import { PublicRoomNotice } from './PublicRoomNotice';
import { RoomHeader, type RoomDialog } from './RoomHeader';
import { SelectionBar } from './SelectionBar';

export type { RoomDialog } from './RoomHeader';

interface RoomViewProps {
  room: RoomInfo;
  waiting: number;
  onOpen: (dialog: RoomDialog) => void;
  onOpenMember: (deviceId: string) => void;
  /** A message the address names, shown and highlighted once the room opens. */
  messageId?: string;
}

/** The field's hint: the other person's name in a direct chat; in a group the `@` tip, which a phone leaves out. */
const placeholderOf = (room: RoomInfo, narrow: boolean): string => {
  const peerName = roomPeer(room)?.name ?? room.peerName;
  if (peerName) {
    return conversationStrings.placeholderDirect(peerName);
  }
  return narrow ? conversationStrings.placeholderRoomShort : conversationStrings.placeholderRoom;
};

/**
 * The other person of a direct chat who is not a contact, named as any of the person's rooms knows it, since the
 * person may not have joined the chat yet.
 */
const strangerOf = (room: RoomInfo, rooms: RoomInfo[]): Person | null => {
  const member = rooms.flatMap((held) => held.members).find((held) => held.personId === room.peer);
  return room.peer && member ? { personId: room.peer, name: member.name } : null;
};

/** Jumps once to the message the address names, as soon as the room's history is read. */
const useJumpAtOpen = (timeline: Timeline, jumpTo: (id: string) => void, messageId: string | undefined) => {
  const done = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (timeline.ready && messageId && done.current !== messageId) {
      done.current = messageId;
      jumpTo(messageId);
    }
  }, [timeline.ready, messageId, jumpTo]);
};

const ADMINS_ONLY = 'border-t border-line px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-label '
  + 'text-muted';

/** In place of the composer when only admins write here. */
const AdminsOnly = () => (
  <p className={ADMINS_ONLY}>
    {roomStrings.adminsOnlyWrite}
  </p>
);

/** The state of one room's messages: its history, the composer's mode, and what the person does to messages. */
const useRoomMessages = (room: RoomInfo, me: string, onOpenMember: (deviceId: string) => void) => {
  const timeline = useTimeline(room.roomId, room.unread);
  const latest = useRef(timeline.messages);
  useEffect(() => {
    latest.current = timeline.messages;
  }, [timeline.messages]);
  const find = useCallback((id: string) => latest.current.find((message) => message.id === id), []);
  const composer = useComposerMode(room.roomId, find, room.draftReply ?? null);
  const state = useMessageInteractions({
    roomId: room.roomId, timeline, members: room.members, me, composer, onOpenMember,
  });
  const bulk = useBulkActions(room.roomId, timeline);
  const media = useComposerMedia({ roomId: room.roomId, onQueued: timeline.put });
  return { timeline, composer, state, bulk, media };
};

interface RoomTopProps {
  room: RoomInfo;
  waiting: number;
  onOpen: (dialog: RoomDialog) => void;
  state: MessageInteractions;
  bulk: BulkActions;
  searching: boolean;
  onSearch: (searching: boolean) => void;
  searchField: RefObject<HTMLInputElement | null>;
}

/** The top of a room: the selection bar while the person picks messages, the search bar, or the header. */
const RoomTop = ({ room, waiting, onOpen, state, bulk, searching, onSearch, searchField }: RoomTopProps) => {
  const { selection, setSheet } = state;
  if (selection.selecting) {
    return (
      <SelectionBar
        selected={selection.selected} onEnd={selection.stop}
        onStar={(messages) => void bulk.star(messages).then(selection.stop)}
        onCopy={(messages) => void bulk.copy(messages).then(selection.stop)}
        onForward={(messages) => setSheet({ kind: 'forward', messages })}
        onDelete={(messages) => setSheet({ kind: 'delete', messages })}
      />
    );
  }
  if (searching) {
    return (
      <RoomSearchBar
        roomId={room.roomId} jumpTo={state.interactions.jumpTo} onClose={() => onSearch(false)} field={searchField}
      />
    );
  }
  return <RoomHeader room={room} waiting={waiting} onOpen={onOpen} onSearch={() => onSearch(true)} />;
};

interface RoomFootProps {
  room: RoomInfo;
  me: string;
  draft: string;
  onQueued: (message: ChatMessage) => void;
  composer: ComposerModeState;
  media: ComposerMedia;
}

/** Under the conversation: the composer, or why the person cannot write here. */
const RoomFoot = ({ room, me, draft, onQueued, composer, media }: RoomFootProps) => {
  const narrow = useMediaQuery('(max-width: 767px)');
  if (room.peer && room.peerLeft) {
    return <PeerLeft room={room} />;
  }
  if (room.mayWrite === false) {
    return <AdminsOnly />;
  }
  return (
    <Composer
      roomId={room.roomId} members={hasRoles(room) ? room.members : []} me={me}
      admin={room.admin && hasRoles(room)} draft={draft}
      placeholder={placeholderOf(room, narrow)} onQueued={onQueued} composerMode={composer} media={media}
    />
  );
};

/**
 * One room: its header, or the selection bar while the person picks messages, its pinned messages, the public room
 * notice, the conversation and the message field. The page keys it by room, so the history, the scroll and the
 * draft of one room never follow the person into another.
 */
export const RoomView = ({ room, waiting, onOpen, onOpenMember, messageId }: RoomViewProps) => {
  const snapshot = useBuccanet();
  const me = snapshot.me?.deviceId ?? '';
  const [opened] = useState(() => ({ readSeq: room.unread > 0 ? room.readSeq : null, draft: room.draft ?? '' }));
  const { timeline, composer, state, bulk, media } = useRoomMessages(room, me, onOpenMember);
  const drop = useFileDrop(room.mayWrite !== false ? media.addFiles : null);
  const [searching, setSearching] = useState(false);
  const searchField = useRef<HTMLInputElement>(null);
  useShortcut(SHORTCUTS.roomSearch, () => (searching ? searchField.current?.focus() : setSearching(true)), 'anywhere');
  const stranger = room.stranger ? strangerOf(room, snapshot.rooms) : null;
  useMarkRead(room.roomId, timeline.messages.findLast((message) => message.seq > 0)?.seq, room.readSeq);
  useJumpAtOpen(timeline, state.interactions.jumpTo, messageId);
  const mentions = useMentionJumps(room, timeline.messages, state.interactions.jumpTo);
  return (
    <main className="relative flex min-w-0 flex-1 flex-col" {...drop.handlers}>
      {drop.over ? <DropZone /> : null}
      <RoomTop
        room={room} waiting={waiting} onOpen={onOpen} state={state} bulk={bulk} searching={searching}
        onSearch={setSearching} searchField={searchField}
      />
      {room.pinned.length > 0 ? <PinnedBar pinned={room.pinned} onJump={state.interactions.jumpTo} /> : null}
      {room.listed ? <PublicRoomNotice /> : null}
      {stranger ? <StrangerBanner roomId={room.roomId} peer={stranger} /> : null}
      <InteractionsContext value={state.interactions}>
        <Conversation
          roomId={room.roomId} timeline={timeline} me={me} members={room.members}
          activity={snapshot.activity[room.roomId] ?? {}} readSeqAtOpen={opened.readSeq} mentions={mentions}
          direct={!hasRoles(room)}
        />
      </InteractionsContext>
      <ToastSlot />
      <RoomFoot
        room={room} me={me} draft={opened.draft} onQueued={timeline.put} composer={composer} media={media}
      />
      <MessageSheets state={state} bulk={bulk} messages={timeline.messages} members={room.members} me={me} />
    </main>
  );
};
