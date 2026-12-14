import { Modal } from '@/components/ui/Modal';
import { roomPeer } from '@/features/chat/utils/roomName';
import { SafetyNumber } from '@/features/safety/components/SafetyNumber';
import type { RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { setRoomSettings } from '../api/roomDetails';
import { roomInfoStrings as t } from '../constants/roomInfoStrings';
import { useRoomActions } from '../hooks/useRoomActions';
import { PeerActions, PeerHeader } from './ContactProfile';
import { ActionDialogs, InfoFoot, PersonalSettings, StarredHere } from './RoomInfoSections';
import { DisappearingChoice } from './RoomSettingsFields';
import { SharedItemsView } from './SharedItemsView';

interface ContactInfoDialogProps {
  room: RoomInfo;
  onJump: (messageId: string) => void;
  onClose: () => void;
}

/** How long new messages stay in the chat; both persons hold it, so either one sets it. */
const Disappearing = ({ room }: { room: RoomInfo }) => {
  const session = useSession();
  const change = (disappearingSecs: number) => void setRoomSettings(session, room.roomId, { disappearingSecs })
    .catch((cause: unknown) => session.showNotice(String(cause)));
  return <DisappearingChoice secs={room.disappearingSecs} onChange={change} />;
};

/**
 * A direct chat's info, as WhatsApp shows a contact: the other person's photo, name, safety number and Block, what
 * the chat shared and starred, the person's settings of the chat, its disappearing messages, and Delete chat.
 */
export const ContactInfoDialog = ({ room, onJump, onClose }: ContactInfoDialogProps) => {
  const actions = useRoomActions(room);
  const peer = roomPeer(room);
  const jump = (id: string) => {
    onClose();
    onJump(id);
  };
  return (
    <Modal title={t.contactTitle} onClose={onClose}>
      <PeerHeader room={room} peer={peer} />
      {peer ? <PeerActions room={room} peer={peer} /> : null}
      {peer ? <SafetyNumber member={peer} /> : null}
      <SharedItemsView roomId={room.roomId} />
      <StarredHere room={room} onJump={jump} />
      <PersonalSettings room={room} actions={actions} />
      <Disappearing room={room} />
      <InfoFoot room={room} onClose={onClose} />
      <ActionDialogs room={room} actions={actions} />
    </Modal>
  );
};
