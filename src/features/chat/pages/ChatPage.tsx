import { useState } from 'react';
import { useParams } from 'react-router';

import { Modal } from '@/components/ui/Modal';
import { useUnlocked } from '@/features/lock/hooks/useUnlocked';
import { useMessageNotifications } from '@/features/notifications/hooks/useMessageNotifications';
import type { RoomInfo } from '@/sdk/types';
import { useBuccanet } from '@/sdk/useBuccanet';

import { AddPeopleDialog } from '@/features/contacts/components/AddPeopleDialog';

import { InviteDialog } from '../components/InviteDialog';
import { MemberSheet } from '../components/MemberSheet';
import { LockedRoom } from '../components/LockedRoom';
import { MembersList, MembersPanel } from '../components/MembersPanel';
import { NewRoomDialog } from '../components/NewRoomDialog';
import { Notice } from '../components/Notice';
import { RoomSidebar } from '../components/RoomSidebar';
import { RoomView, type RoomDialog } from '../components/RoomView';
import { RulesDialog } from '../components/RulesDialog';
import { roomStrings } from '../constants/roomStrings';

interface RoomPaneProps {
  room: RoomInfo | undefined;
  waiting: number;
  onOpen: (dialog: RoomDialog) => void;
  onOpenMember: (deviceId: string) => void;
  messageId: string | undefined;
}

/** The open room, its unlock screen while it is locked, or the invitation to pick one. */
const RoomPane = ({ room, waiting, onOpen, onOpenMember, messageId }: RoomPaneProps) => {
  const unlocked = useUnlocked(room?.roomId ?? '');
  if (!room) {
    return (
      <section className="grid flex-1 place-items-center p-6 text-center text-muted max-md:hidden">
        <p>{roomStrings.pickRoom}</p>
      </section>
    );
  }
  if (room.locked && !unlocked) {
    return <LockedRoom room={room} waiting={waiting} onOpen={onOpen} />;
  }
  return (
    <RoomView
      key={room.roomId} room={room} waiting={waiting} onOpen={onOpen} onOpenMember={onOpenMember} messageId={messageId}
    />
  );
};

export const ChatPage = () => {
  useMessageNotifications();
  const { roomId, messageId } = useParams();
  const state = useBuccanet();
  const [creating, setCreating] = useState(false);
  const [dialog, setDialog] = useState<RoomDialog | null>(null);
  const [memberId, setMemberId] = useState<string | null>(null);
  const room = state.rooms.find((candidate) => candidate.roomId === roomId);
  const pendingHere = state.pending.filter((request) => request.roomId === roomId);
  const me = state.me?.deviceId ?? '';
  const close = () => setDialog(null);
  const member = room?.members.find((candidate) => candidate.deviceId === memberId);

  return (
    <div className="flex h-full">
      <RoomSidebar hidden={Boolean(roomId)} onCreate={() => setCreating(true)} />
      <RoomPane
        room={room} waiting={pendingHere.length} onOpen={setDialog} onOpenMember={setMemberId} messageId={messageId}
      />
      {room ? <MembersPanel room={room} pending={pendingHere} me={me} /> : null}
      {dialog === 'people' && room ? (
        <Modal title={roomStrings.people} onClose={close}>
          <MembersList room={room} pending={pendingHere} me={me} />
        </Modal>
      ) : null}
      {creating ? <NewRoomDialog onClose={() => setCreating(false)} /> : null}
      {dialog === 'invite' && room ? <InviteDialog roomId={room.roomId} onClose={close} /> : null}
      {dialog === 'rules' && room ? <RulesDialog room={room} onClose={close} /> : null}
      {dialog === 'add' && room ? <AddPeopleDialog room={room} onClose={close} /> : null}
      {room && member ? <MemberSheet room={room} member={member} me={me} onClose={() => setMemberId(null)} /> : null}
      <Notice />
    </div>
  );
};
