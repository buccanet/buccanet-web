import { ChoiceList } from '@/components/ui/ChoiceList';
import { Toggle } from '@/components/ui/Toggle';
import type { SettingsEdit } from '@/sdk/roomTypes';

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

/** A room's settings as they stand, whole. */
export type RoomSettingsValues = Required<SettingsEdit>;

interface RoomSettingsFieldsProps {
  values: RoomSettingsValues;
  /** Takes the one setting the person changed. */
  onChange: (edit: SettingsEdit) => void;
}

/** Who writes, how long messages stay and history for new members, for a room or a group being made. */
export const RoomSettingsFields = ({ values, onChange }: RoomSettingsFieldsProps) => (
  <>
    <ChoiceList
      label={t.whoWrites} choices={WRITERS} value={values.adminsOnly ? 'admins' : 'everyone'}
      onChange={(value) => onChange({ adminsOnly: value === 'admins' })}
    />
    <ChoiceList
      label={t.disappearing} choices={DISAPPEARING} value={spanOf(values.disappearingSecs)}
      onChange={(value) => onChange({ disappearingSecs: SPANS[value] })}
    />
    <Toggle
      label={t.history} hint={t.historyHint} checked={values.shareHistory}
      onChange={(shareHistory) => onChange({ shareHistory })}
    />
  </>
);
