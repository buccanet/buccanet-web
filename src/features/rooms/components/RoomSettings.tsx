import { Toggle } from '@/components/ui/Toggle';
import { roomDialogStrings } from '@/features/chat/constants/roomDialogStrings';
import type { RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { setRoomSettings } from '../api/roomDetails';
import { roomInfoStrings as t } from '../constants/roomInfoStrings';
import { InviteLinks } from './InviteLinks';
import { RoomSettingsFields } from './RoomSettingsFields';

const settingsOf = ({ adminsOnly, disappearingSecs, shareHistory }: RoomInfo) =>
  ({ adminsOnly, disappearingSecs, shareHistory });

/**
 * What a group's admins decide for everyone: who sends messages, whether each join waits for an admin, what new
 * members see, how long messages stay, and the invite links. Members who are not admins read them, and are told
 * only admins change them.
 */
export const RoomSettings = ({ room }: { room: RoomInfo }) => {
  const session = useSession();
  const change = (edit: Parameters<typeof setRoomSettings>[2]) => void setRoomSettings(session, room.roomId, edit)
    .catch((cause: unknown) => session.showNotice(cause instanceof Error ? cause.message : String(cause)));
  return (
    <section aria-label={t.adminSettings} className="space-y-4 rounded-control border border-line p-4">
      <h3 className="text-label font-semibold">{t.adminSettings}</h3>
      {room.admin ? null : <p className="text-caption text-muted">{t.onlyAdminsChange}</p>}
      <RoomSettingsFields values={settingsOf(room)} onChange={change} disabled={!room.admin} />
      <Toggle
        label={roomDialogStrings.approval} checked={room.policy.approval} disabled={!room.admin}
        hint={room.policy.approval ? t.approvalOnHint : t.approvalOffHint}
        onChange={(approval) => change({ approval })}
      />
      {room.admin ? <InviteLinks roomId={room.roomId} /> : null}
    </section>
  );
};
