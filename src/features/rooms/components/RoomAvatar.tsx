import { Avatar } from '@/components/ui/Avatar';
import { roomName, roomPeer } from '@/features/chat/utils/roomName';
import type { RoomInfo } from '@/sdk/types';
import { usePhotoUrl } from '@/sdk/useBuccanet';

import { useRoomPhoto } from '../hooks/useRoomPhoto';

/** A room's face: the other person's photo in a direct chat, else the room's photo, else its initials. */
export const RoomAvatar = ({ room, size = 44 }: { room: RoomInfo; size?: number }) => {
  const peer = roomPeer(room);
  const peerPhoto = usePhotoUrl(peer?.photo);
  const photo = useRoomPhoto(room);
  const src = peer ? peerPhoto : photo ?? undefined;
  return <Avatar name={roomName(room)} kind={peer?.kind ?? 'human'} size={size} src={src} />;
};
