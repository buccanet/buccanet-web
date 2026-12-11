import type { RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { setRoomSettings } from '../api/roomDetails';
import { roomInfoStrings as t } from '../constants/roomInfoStrings';
import { RoomSettingsFields } from './RoomSettingsFields';

const settingsOf = ({ adminsOnly, disappearingSecs, shareHistory }: RoomInfo) =>
  ({ adminsOnly, disappearingSecs, shareHistory });

/** What a room's admins decide for everyone: who writes, how long messages stay, history for new members. */
export const RoomSettings = ({ room }: { room: RoomInfo }) => {
  const session = useSession();
  const change = (edit: Parameters<typeof setRoomSettings>[2]) =>
    void setRoomSettings(session, room.roomId, edit).catch((cause: unknown) => session.showNotice(String(cause)));
  return (
    <section className="space-y-4 rounded-control border border-line p-4">
      <h3 className="text-label font-semibold">{t.adminSettings}</h3>
      <RoomSettingsFields values={settingsOf(room)} onChange={change} />
    </section>
  );
};
