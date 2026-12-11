import { ChoiceList } from '@/components/ui/ChoiceList';
import { Toggle } from '@/components/ui/Toggle';
import type { RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { setRoomSettings } from '../api/roomDetails';
import { roomInfoStrings as t } from '../constants/roomInfoStrings';

const DAY_SECS = 86_400;

type Span = 'off' | 'day' | 'week' | 'quarter';

const SPANS: Record<Span, number> = { off: 0, day: DAY_SECS, week: 7 * DAY_SECS, quarter: 90 * DAY_SECS };

const spanOf = (secs: number): Span | null =>
  (Object.entries(SPANS) as [Span, number][]).find(([, value]) => value === secs)?.[0] ?? null;

const WRITERS = [{ value: 'everyone', label: t.everyone }, { value: 'admins', label: t.adminsOnly }] as const;
const DISAPPEARING = [
  { value: 'off', label: t.disappearingOff }, { value: 'day', label: t.day },
  { value: 'week', label: t.week }, { value: 'quarter', label: t.quarter },
] as const;

/** What a room's admins decide for everyone: who writes, how long messages stay, history for new members. */
export const RoomSettings = ({ room }: { room: RoomInfo }) => {
  const session = useSession();
  const change = (edit: Parameters<typeof setRoomSettings>[2]) =>
    void setRoomSettings(session, room.roomId, edit).catch((cause: unknown) => session.showNotice(String(cause)));
  return (
    <section className="space-y-4 rounded-control border border-line p-4">
      <h3 className="text-label font-semibold">{t.adminSettings}</h3>
      <ChoiceList
        label={t.whoWrites} choices={WRITERS} value={room.adminsOnly ? 'admins' : 'everyone'}
        onChange={(value) => change({ adminsOnly: value === 'admins' })}
      />
      <ChoiceList
        label={t.disappearing} choices={DISAPPEARING} value={spanOf(room.disappearingSecs)}
        onChange={(value) => change({ disappearingSecs: SPANS[value] })}
      />
      <Toggle
        label={t.history} hint={t.historyHint} checked={room.shareHistory}
        onChange={(shareHistory) => change({ shareHistory })}
      />
    </section>
  );
};
