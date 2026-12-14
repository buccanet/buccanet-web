import { Avatar } from '@/components/ui/Avatar';
import { MemberButtons } from '@/features/chat/components/MembersPanel';
import { useMemberActions } from '@/features/chat/hooks/useMemberActions';
import { roomName } from '@/features/chat/utils/roomName';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import { VerifiedMark } from '@/features/safety/components/VerifiedMark';
import type { MemberInfo, RoomInfo } from '@/sdk/types';
import { useBuccanet } from '@/sdk/useBuccanet';

/** The other person of a direct chat: its photo and name, or the chat's name while it has not joined yet. */
export const PeerHeader = ({ room, peer }: { room: RoomInfo; peer: MemberInfo | undefined }) => (
  <section className="flex flex-col items-center gap-3 text-center">
    {peer
      ? <PhotoAvatar name={peer.name} kind={peer.kind} photo={peer.photo} size={96} />
      : <Avatar name={roomName(room)} kind="human" size={96} />}
    <h2 className="flex items-center gap-2 text-title font-semibold">
      {peer?.name ?? roomName(room)}
      {peer?.verified ? <VerifiedMark /> : null}
    </h2>
  </section>
);

/** What the person can do with the other person of a direct chat: add it, report it, block or unblock it. */
export const PeerActions = ({ room, peer }: { room: RoomInfo; peer: MemberInfo }) => {
  const me = useBuccanet().me?.deviceId ?? '';
  const actions = useMemberActions(room, peer, me);
  return (
    <div className="flex flex-col items-center gap-1">
      <MemberButtons member={peer} actions={actions} />
      {actions.error ? <p role="alert" className="text-caption text-danger">{actions.error}</p> : null}
    </div>
  );
};
