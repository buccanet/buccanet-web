import { useNavigate } from 'react-router';

import { roomPeer } from '@/features/chat/utils/roomName';
import { SafetyNumber } from '@/features/safety/components/SafetyNumber';
import type { RoomInfo } from '@/sdk/types';

import { roomInfoStrings as t } from '../constants/roomInfoStrings';
import { PeerActions, PeerHeader } from './ContactProfile';
import { StarredHere } from './RoomInfoSections';
import { SharedItemsView } from './SharedItemsView';

/**
 * Beside a direct chat on wide screens, in place of the members list: the other person's photo and name, its safety
 * number, what the chat shared and starred, and at the foot Report and Block.
 */
export const ContactPanel = ({ room }: { room: RoomInfo }) => {
  const navigate = useNavigate();
  const peer = roomPeer(room);
  return (
    <aside
      aria-label={t.contactTitle}
      className="scroll-thin w-72 shrink-0 space-y-5 overflow-y-auto border-s border-line p-4 max-lg:hidden"
    >
      <PeerHeader room={room} peer={peer} />
      {peer ? <SafetyNumber member={peer} /> : null}
      <SharedItemsView roomId={room.roomId} />
      <StarredHere room={room} onJump={(id) => void navigate(`/chat/${room.roomId}/m/${id}`)} />
      {peer ? <PeerActions room={room} peer={peer} /> : null}
    </aside>
  );
};
