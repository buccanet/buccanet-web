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

/** The settings these fields show, whole: who writes, how long messages stay, history for new members. */
export type RoomSettingsValues = Required<Pick<SettingsEdit, 'adminsOnly' | 'disappearingSecs' | 'shareHistory'>>;

interface RoomSettingsFieldsProps {
  values: RoomSettingsValues;
  /** Takes the one setting the person changed. */
  onChange: (edit: SettingsEdit) => void;
  /** Shows the settings without letting the person change them, as for a member who is not an admin. */
  disabled?: boolean;
}

/** How long new messages stay: off, a day, a week or 90 days, for a group or a direct chat. */
interface DisappearingChoiceProps {
  secs: number;
  onChange: (secs: number) => void;
  disabled?: boolean;
}

export const DisappearingChoice = ({ secs, onChange, disabled = false }: DisappearingChoiceProps) => (
  <ChoiceList
    label={t.disappearing} choices={DISAPPEARING} value={spanOf(secs)} onChange={(value) => onChange(SPANS[value])}
    disabled={disabled}
  />
);

/** Who writes, how long messages stay and history for new members, for a room or a group being made. */
export const RoomSettingsFields = ({ values, onChange, disabled = false }: RoomSettingsFieldsProps) => (
  <>
    <ChoiceList
      label={t.whoWrites} choices={WRITERS} value={values.adminsOnly ? 'admins' : 'everyone'}
      onChange={(value) => onChange({ adminsOnly: value === 'admins' })} disabled={disabled}
    />
    <DisappearingChoice
      secs={values.disappearingSecs} onChange={(disappearingSecs) => onChange({ disappearingSecs })}
      disabled={disabled}
    />
    <Toggle
      label={t.history} hint={t.historyHint} checked={values.shareHistory}
      onChange={(shareHistory) => onChange({ shareHistory })} disabled={disabled}
    />
  </>
);
