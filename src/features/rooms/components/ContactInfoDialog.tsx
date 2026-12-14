import { Modal } from '@/components/ui/Modal';
import { MemberButtons } from '@/features/chat/components/MembersPanel';
import { useMemberActions } from '@/features/chat/hooks/useMemberActions';
import { roomName, roomPeer } from '@/features/chat/utils/roomName';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import { SafetyNumber } from '@/features/safety/components/SafetyNumber';
import { VerifiedMark } from '@/features/safety/components/VerifiedMark';
import type { MemberInfo, RoomInfo } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { setRoomSettings } from '../api/roomDetails';
import { roomInfoStrings as t } from '../constants/roomInfoStrings';
import { useRoomActions } from '../hooks/useRoomActions';
import { ActionDialogs, InfoFoot, PersonalSettings, StarredHere } from './RoomInfoSections';
import { DisappearingChoice } from './RoomSettingsFields';
import { SharedItemsView } from './SharedItemsView';

interface ContactInfoDialogProps {
  room: RoomInfo;
  onJump: (messageId: string) => void;
  onClose: () => void;
}

/** The other person once it joined: its photo and name, what the person can do with it, and its safety number. */
const Peer = ({ room, peer }: { room: RoomInfo; peer: MemberInfo }) => {
  const me = useBuccanet().me?.deviceId ?? '';
  const actions = useMemberActions(room, peer, me);
  return (
    <section className="flex flex-col items-center gap-3 text-center">
      <PhotoAvatar name={peer.name} kind={peer.kind} photo={peer.photo} size={96} />
      <p className="flex items-center gap-2 text-title font-semibold">
        {peer.name}
        {peer.verified ? <VerifiedMark /> : null}
      </p>
      <MemberButtons member={peer} actions={actions} />
      {actions.error ? <p role="alert" className="text-caption text-danger">{actions.error}</p> : null}
      <div className="w-full text-start"><SafetyNumber member={peer} /></div>
    </section>
  );
};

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
      {peer ? <Peer room={room} peer={peer} /> : (
        <p className="text-center text-title font-semibold">{roomName(room)}</p>
      )}
      <SharedItemsView roomId={room.roomId} />
      <StarredHere room={room} onJump={jump} />
      <PersonalSettings room={room} actions={actions} />
      <Disappearing room={room} />
      <InfoFoot room={room} onClose={onClose} />
      <ActionDialogs room={room} actions={actions} />
    </Modal>
  );
};
