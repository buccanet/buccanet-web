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
  const change = (edit: Parameters<typeof setRoomSettings>[2]) =>
    void setRoomSettings(session, room.roomId, edit).catch((cause: unknown) => session.showNotice(String(cause)));
  return (
    <section aria-label={t.adminSettings} className="space-y-4 rounded-control border border-line p-4">
      <h3 className="text-label font-semibold">{t.adminSettings}</h3>
      {room.admin ? null : <p className="text-caption text-muted">{t.onlyAdminsChange}</p>}
      <RoomSettingsFields values={settingsOf(room)} onChange={change} disabled={!room.admin} />
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-label font-medium">{roomDialogStrings.approval}</p>
          <p className="text-caption text-muted">{t.approvalFixed}</p>
        </div>
        <span className="text-label text-muted">{room.policy.approval ? t.on : t.off}</span>
      </div>
      {room.admin ? <InviteLinks roomId={room.roomId} /> : null}
    </section>
  );
};
