import { useState } from 'react';

import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { roomDialogStrings } from '@/features/chat/constants/roomDialogStrings';
import { pickFiles } from '@/features/media/utils/filePicker';
import { roomPhotoBytes } from '@/features/rooms/utils/roomPhotoBytes';

import { groupStrings as t } from '../constants/groupStrings';
import type { GroupChoices } from '../hooks/useGroupDraft';

interface DetailsStepProps {
  choices: GroupChoices;
  onChange: (patch: Partial<GroupChoices>) => void;
}

/** The photo the person picks, squared and made smaller than 64 KB, or the words saying it could not be. */
const usePhotoPick = (choices: GroupChoices, onChange: DetailsStepProps['onChange']) => {
  const [error, setError] = useState<string | null>(null);
  const pick = async () => {
    const [file] = await pickFiles({ accept: 'image/*', multiple: false });
    if (!file) {
      return;
    }
    const bytes = await roomPhotoBytes(file);
    setError(bytes ? null : t.photoTooLarge);
    if (bytes) {
      const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' }));
      onChange({ photo: { bytes, url } });
    }
  };
  const remove = () => onChange({ photo: null });
  return { error, pick, remove, url: choices.photo?.url };
};

/** The second step: the group's name, its photo cropped to a square, and what it is for. */
export const DetailsStep = ({ choices, onChange }: DetailsStepProps) => {
  const photo = usePhotoPick(choices, onChange);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Avatar name={choices.title || '?'} kind="human" size={72} src={photo.url} />
        <div className="flex flex-wrap gap-2">
          <Button size="small" variant="outline" onClick={() => void photo.pick()}>
            {photo.url ? t.changePhoto : t.addPhoto}
          </Button>
          {photo.url ? <Button size="small" variant="ghost" onClick={photo.remove}>{t.removePhoto}</Button> : null}
        </div>
      </div>
      {photo.error ? <p role="alert" className="text-label text-danger">{photo.error}</p> : null}
      <TextField
        id="group-title" label={roomDialogStrings.roomName} maxLength={80} autoFocus value={choices.title}
        onChange={(event) => onChange({ title: event.target.value })}
      />
      <TextArea
        id="group-description" label={t.description} hint={t.descriptionHint} rows={3} value={choices.description}
        onChange={(event) => onChange({ description: event.target.value })}
      />
    </div>
  );
};
