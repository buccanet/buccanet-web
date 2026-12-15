import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';

import { Modal } from '@/components/ui/Modal';
import { useShortcut } from '@/components/ui/shortcuts';
import { AddPeopleDialog } from '@/features/contacts/components/AddPeopleDialog';
import { NewGroupDialog } from '@/features/groups/components/NewGroupDialog';
import { useUnlocked } from '@/features/lock/hooks/useUnlocked';
import { MiniPlayer } from '@/features/media/components/MiniPlayer';
import { useMessageNotifications } from '@/features/notifications/hooks/useMessageNotifications';
import { ProfileDialog } from '@/features/profile/components/ProfileDialog';
import { ContactInfoDialog } from '@/features/rooms/components/ContactInfoDialog';
import { ContactPanel } from '@/features/rooms/components/ContactPanel';
import { RoomInfoDialog } from '@/features/rooms/components/RoomInfoDialog';
import type { PendingJoin, RoomInfo } from '@/sdk/types';
import { useBuccanet } from '@/sdk/useBuccanet';

import { InviteDialog } from '../components/InviteDialog';
import { LockedRoom } from '../components/LockedRoom';
import { MemberSheet } from '../components/MemberSheet';
import { MembersList, MembersPanel } from '../components/MembersPanel';
import { Notice } from '../components/Notice';
import { RoomSidebar } from '../components/RoomSidebar';
import { RoomView, type RoomDialog } from '../components/RoomView';
import { RulesDialog } from '../components/RulesDialog';
import { ShortcutsDialog } from '../components/ShortcutsDialog';
import { UnsentNotice } from '../components/UnsentNotice';
import { roomStrings } from '../constants/roomStrings';
import { SHORTCUTS } from '../constants/shortcuts';
import { hasRoles } from '../utils/roomRoles';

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
      <main className="grid flex-1 place-items-center p-6 text-center text-muted max-md:sr-only">
        <h1 className="sr-only">{roomStrings.appName}</h1>
        <p>{roomStrings.pickRoom}</p>
      </main>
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

interface RoomDialogsProps {
  room: RoomInfo;
  dialog: RoomDialog | null;
  pending: PendingJoin[];
  me: string;
  memberId: string | null;
  onDialog: (dialog: RoomDialog | null) => void;
  onMember: (deviceId: string | null) => void;
}

/** The dialogs of the open room: its people, invitation, rules, details, new members and one member's sheet. */
const RoomDialogs = ({ room, dialog, pending, me, memberId, onDialog, onMember }: RoomDialogsProps) => {
  const navigate = useNavigate();
  const close = () => onDialog(null);
  const member = room.members.find((candidate) => candidate.deviceId === memberId);
  return (
    <>
      {dialog === 'people' ? (
        <Modal title={roomStrings.people} onClose={close}>
          <MembersList room={room} pending={pending} me={me} onOpenMember={onMember} />
        </Modal>
      ) : null}
      {dialog === 'invite' ? <InviteDialog roomId={room.roomId} onClose={close} /> : null}
      {dialog === 'rules' ? <RulesDialog room={room} onClose={close} /> : null}
      {dialog === 'info' && !hasRoles(room) ? (
        <ContactInfoDialog
          room={room} onClose={close} onJump={(id) => void navigate(`/chat/${room.roomId}/m/${id}`)}
        />
      ) : null}
      {dialog === 'info' && hasRoles(room) ? (
        <RoomInfoDialog
          room={room}
          onClose={close}
          onOpenMember={onMember}
          onOpenRules={() => onDialog('rules')}
          onJump={(id) => void navigate(`/chat/${room.roomId}/m/${id}`)}
        />
      ) : null}
      {dialog === 'add' ? <AddPeopleDialog room={room} onClose={close} /> : null}
      {member && member.deviceId === me ? <ProfileDialog onClose={() => onMember(null)} /> : null}
      {member && member.deviceId !== me ? (
        <MemberSheet room={room} member={member} me={me} onClose={() => onMember(null)} />
      ) : null}
    </>
  );
};

/**
 * The dialog and member sheet open over a room. They belong to that room, so moving to another one, as Message
 * from a member does, closes them.
 */
const useRoomDialog = (roomId: string | undefined) => {
  const [open, setOpen] = useState<{ roomId?: string; dialog: RoomDialog } | null>(null);
  const [member, setMember] = useState<{ roomId?: string; deviceId: string } | null>(null);
  return {
    dialog: open && open.roomId === roomId ? open.dialog : null,
    setDialog: (dialog: RoomDialog | null) => setOpen(dialog ? { roomId, dialog } : null),
    memberId: member && member.roomId === roomId ? member.deviceId : null,
    setMemberId: (deviceId: string | null) => setMember(deviceId ? { roomId, deviceId } : null),
  };
};

/** The keyboard shortcuts sheet, which Cmd or Ctrl and / opens and closes from anywhere in the chat screen. */
const ShortcutsSheet = () => {
  const [open, setOpen] = useState(false);
  useShortcut(SHORTCUTS.help, () => setOpen((shown) => !shown), 'anywhere');
  return open ? <ShortcutsDialog onClose={() => setOpen(false)} /> : null;
};

/** The chat screen: the room list, the open room with its members, and the dialogs it opens. */
export const ChatPage = () => {
  useMessageNotifications();
  const { roomId, messageId } = useParams();
  const state = useBuccanet();
  const [creating, setCreating] = useState(false);
  const { dialog, setDialog, memberId, setMemberId } = useRoomDialog(roomId);
  const room = state.rooms.find((candidate) => candidate.roomId === roomId);
  const pendingHere = state.pending.filter((request) => request.roomId === roomId);
  const me = state.me?.deviceId ?? '';

  return (
    <div className="flex h-full">
      <RoomSidebar hidden={Boolean(roomId)} onCreate={() => setCreating(true)} />
      <RoomPane
        room={room} waiting={pendingHere.length} onOpen={setDialog} onOpenMember={setMemberId} messageId={messageId}
      />
      {room && hasRoles(room) ? (
        <MembersPanel room={room} pending={pendingHere} me={me} onOpenMember={setMemberId} />
      ) : null}
      {room && !hasRoles(room) ? <ContactPanel room={room} /> : null}
      {creating ? <NewGroupDialog onClose={() => setCreating(false)} /> : null}
      {room ? (
        <RoomDialogs
          room={room}
          dialog={dialog}
          pending={pendingHere}
          me={me}
          memberId={memberId}
          onDialog={setDialog}
          onMember={setMemberId}
        />
      ) : null}
      <MiniPlayer />
      <Notice />
      <UnsentNotice />
      <ShortcutsSheet />
    </div>
  );
};
