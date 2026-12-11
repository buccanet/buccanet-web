import { TextField } from '@/components/ui/TextField';
import { Toggle } from '@/components/ui/Toggle';
import { roomDialogStrings } from '@/features/chat/constants/roomDialogStrings';
import { RoomSettingsFields } from '@/features/rooms/components/RoomSettingsFields';

import type { GroupChoices } from '../hooks/useGroupDraft';

interface SettingsStepProps {
  choices: GroupChoices;
  onChange: (patch: Partial<GroupChoices>) => void;
}

/** The third step: how people join and how many, who writes, how long messages stay, history for newcomers. */
export const SettingsStep = ({ choices, onChange }: SettingsStepProps) => (
  <div className="space-y-5">
    <Toggle
      label={roomDialogStrings.approval} hint={roomDialogStrings.approvalHint} checked={choices.approval}
      onChange={(approval) => onChange({ approval })}
    />
    <TextField
      id="group-max" label={roomDialogStrings.memberLimit} type="number" min={2} max={1000} value={choices.maxMembers}
      onChange={(event) => onChange({ maxMembers: Number(event.target.value) })}
    />
    <RoomSettingsFields
      values={choices.settings} onChange={(edit) => onChange({ settings: { ...choices.settings, ...edit } })}
    />
  </div>
);
